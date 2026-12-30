'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import type { ProfileDataProps } from '@/_types/profile-data'
import type { SchedulingService } from '@/_types/scheduling'
import { authorizeProfileUpdate } from '@/actions/_helpers/business.helper'
import {
  isWithinPlanLimit,
  resolveActiveSchedulingPlanKey,
} from '@/configs/plans-scheduling'
import { db } from '@/lib/firebase'
import { getSchedulingPlansConfig } from '@/lib/scheduling/plans-store'
import { sanitizePlainText } from '@/lib/scheduling/sanitize'

const serviceInputSchema = z.object({
  profileId: z.string().min(1),
  serviceId: z.string().min(1).optional(),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(240).optional().default(''),
  durationMinutes: z.number().int().min(15).max(480),
  priceCents: z.number().int().min(0).max(10000000).nullable().optional(),
  isActive: z.boolean().default(true),
})

export type UpsertSchedulingServiceInput = z.infer<typeof serviceInputSchema>

export async function upsertSchedulingServiceAction(
  input: UpsertSchedulingServiceInput
): Promise<
  { success: true; service: SchedulingService } | { success: false; error: string }
> {
  const parsed = serviceInputSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Dados do serviço inválidos',
    }
  }

  const data = parsed.data
  const auth = await authorizeProfileUpdate(data.profileId)
  if (auth.error) return auth.error

  const servicesCol = db
    .collection('scheduling_configs')
    .doc(data.profileId)
    .collection('services')

  const [profileDoc, plansMap] = await Promise.all([
    auth.profileRef.get(),
    getSchedulingPlansConfig(),
  ])

  const profile = profileDoc.data() as ProfileDataProps
  const planKey = resolveActiveSchedulingPlanKey(profile.schedulingPlan)
  const plan = plansMap[planKey]

  const now = Date.now()
  const sanitizedName = sanitizePlainText(data.name, 80)
  const sanitizedDescription = data.description
    ? sanitizePlainText(data.description, 240)
    : ''

  if (data.serviceId) {
    const docRef = servicesCol.doc(data.serviceId)
    const existing = await docRef.get()
    if (!existing.exists) {
      return { success: false, error: 'Serviço não encontrado' }
    }

    const updated: SchedulingService = {
      ...(existing.data() as Omit<SchedulingService, 'id'>),
      id: docRef.id,
      name: sanitizedName,
      description: sanitizedDescription,
      durationMinutes: data.durationMinutes,
      priceCents: data.priceCents ?? null,
      isActive: data.isActive,
      updatedAt: now,
    }

    await docRef.set(updated, { merge: true })
    revalidatePath('/dashboard/agendamento')
    revalidatePath(`/agendar/${profile.slug}`)
    return { success: true, service: updated }
  }

  // Enforce plan service limit on creation.
  const currentSnap = await servicesCol.get()
  if (!isWithinPlanLimit(currentSnap.size, plan.limits.maxServices)) {
    return {
      success: false,
      error: `Seu plano (${plan.title}) permite no máximo ${plan.limits.maxServices} serviços agendáveis. Faça upgrade para adicionar mais.`,
    }
  }

  const newDocRef = servicesCol.doc()
  const created: SchedulingService = {
    id: newDocRef.id,
    name: sanitizedName,
    description: sanitizedDescription,
    durationMinutes: data.durationMinutes,
    priceCents: data.priceCents ?? null,
    isActive: data.isActive,
    createdAt: now,
    updatedAt: now,
  }

  await newDocRef.set(created)
  revalidatePath('/dashboard/agendamento')
  revalidatePath(`/agendar/${profile.slug}`)
  return { success: true, service: created }
}

export async function deleteSchedulingServiceAction(
  profileId: string,
  serviceId: string
): Promise<{ success: true } | { success: false; error: string }> {
  const auth = await authorizeProfileUpdate(profileId)
  if (auth.error) return auth.error

  const profileDoc = await auth.profileRef.get()
  const profile = profileDoc.data() as ProfileDataProps

  await db
    .collection('scheduling_configs')
    .doc(profileId)
    .collection('services')
    .doc(serviceId)
    .delete()

  revalidatePath('/dashboard/agendamento')
  revalidatePath(`/agendar/${profile.slug}`)
  return { success: true }
}
