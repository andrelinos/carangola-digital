'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import type { ProfileDataProps } from '@/_types/profile-data'
import type {
  SchedulingProfessional,
  WeeklyAvailability,
} from '@/_types/scheduling'
import { authorizeProfileUpdate } from '@/actions/_helpers/business.helper'
import {
  isWithinPlanLimit,
  resolveActiveSchedulingPlanKey,
} from '@/configs/plans-scheduling'
import { db } from '@/lib/firebase'
import { getSchedulingPlansConfig } from '@/lib/scheduling/plans-store'
import { parseTimeToMinutes } from '@/lib/scheduling/slots'
import { sanitizePlainText } from '@/lib/scheduling/sanitize'

const timeShiftSchema = z
  .object({
    start: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Horário inicial inválido'),
    end: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Horário final inválido'),
  })
  .refine(
    shift => {
      const start = parseTimeToMinutes(shift.start)
      const end = parseTimeToMinutes(shift.end)
      return start !== null && end !== null && start < end
    },
    { message: 'Horário final deve ser maior que o inicial' }
  )

const dayAvailabilitySchema = z.object({
  enabled: z.boolean(),
  shifts: z.array(timeShiftSchema).max(4),
})

const weeklyAvailabilitySchema = z.object({
  monday: dayAvailabilitySchema,
  tuesday: dayAvailabilitySchema,
  wednesday: dayAvailabilitySchema,
  thursday: dayAvailabilitySchema,
  friday: dayAvailabilitySchema,
  saturday: dayAvailabilitySchema,
  sunday: dayAvailabilitySchema,
})

const professionalInputSchema = z.object({
  profileId: z.string().min(1),
  professionalId: z.string().min(1).optional(),
  name: z.string().trim().min(2).max(80),
  role: z.string().trim().max(60).optional().default(''),
  isActive: z.boolean().default(true),
  weeklySchedule: weeklyAvailabilitySchema,
  serviceIds: z.array(z.string().min(1)).max(100).default([]),
})

export type UpsertSchedulingProfessionalInput = z.infer<
  typeof professionalInputSchema
>

function normalizeScheduleForPlan(
  schedule: WeeklyAvailability,
  allowMultipleShifts: boolean
): WeeklyAvailability {
  if (allowMultipleShifts) return schedule

  return {
    monday: { ...schedule.monday, shifts: schedule.monday.shifts.slice(0, 1) },
    tuesday: { ...schedule.tuesday, shifts: schedule.tuesday.shifts.slice(0, 1) },
    wednesday: {
      ...schedule.wednesday,
      shifts: schedule.wednesday.shifts.slice(0, 1),
    },
    thursday: {
      ...schedule.thursday,
      shifts: schedule.thursday.shifts.slice(0, 1),
    },
    friday: { ...schedule.friday, shifts: schedule.friday.shifts.slice(0, 1) },
    saturday: {
      ...schedule.saturday,
      shifts: schedule.saturday.shifts.slice(0, 1),
    },
    sunday: { ...schedule.sunday, shifts: schedule.sunday.shifts.slice(0, 1) },
  }
}

export async function upsertSchedulingProfessionalAction(
  input: UpsertSchedulingProfessionalInput
): Promise<
  | { success: true; professional: SchedulingProfessional }
  | { success: false; error: string }
> {
  const parsed = professionalInputSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Dados do profissional inválidos',
    }
  }

  const data = parsed.data
  const auth = await authorizeProfileUpdate(data.profileId)
  if (auth.error) return auth.error

  const professionalsCol = db
    .collection('scheduling_configs')
    .doc(data.profileId)
    .collection('professionals')

  const [profileDoc, plansMap] = await Promise.all([
    auth.profileRef.get(),
    getSchedulingPlansConfig(),
  ])

  const profile = profileDoc.data() as ProfileDataProps
  const planKey = resolveActiveSchedulingPlanKey(profile.schedulingPlan)
  const plan = plansMap[planKey]

  const now = Date.now()
  const sanitizedName = sanitizePlainText(data.name, 80)
  const sanitizedRole = data.role ? sanitizePlainText(data.role, 60) : ''
  const schedule = normalizeScheduleForPlan(
    data.weeklySchedule,
    plan.features.multipleShiftsPerDay
  )

  if (data.professionalId) {
    const docRef = professionalsCol.doc(data.professionalId)
    const existing = await docRef.get()
    if (!existing.exists) {
      return { success: false, error: 'Profissional não encontrado' }
    }

    const updated: SchedulingProfessional = {
      ...(existing.data() as Omit<SchedulingProfessional, 'id'>),
      id: docRef.id,
      name: sanitizedName,
      role: sanitizedRole,
      isActive: data.isActive,
      weeklySchedule: schedule,
      serviceIds: data.serviceIds,
      updatedAt: now,
    }

    await docRef.set(updated, { merge: true })
    revalidatePath('/dashboard/agendamento')
    revalidatePath(`/agendar/${profile.slug}`)
    return { success: true, professional: updated }
  }

  // Enforce plan professionals limit on creation.
  const currentSnap = await professionalsCol.get()
  if (!isWithinPlanLimit(currentSnap.size, plan.limits.maxProfessionals)) {
    return {
      success: false,
      error: `Seu plano (${plan.title}) permite no máximo ${plan.limits.maxProfessionals} profissional(is). Faça upgrade para adicionar mais agendas.`,
    }
  }

  const newDocRef = professionalsCol.doc()
  const created: SchedulingProfessional = {
    id: newDocRef.id,
    name: sanitizedName,
    role: sanitizedRole,
    isActive: data.isActive,
    weeklySchedule: schedule,
    serviceIds: data.serviceIds,
    createdAt: now,
    updatedAt: now,
  }

  await newDocRef.set(created)
  revalidatePath('/dashboard/agendamento')
  revalidatePath(`/agendar/${profile.slug}`)
  return { success: true, professional: created }
}

export async function deleteSchedulingProfessionalAction(
  profileId: string,
  professionalId: string
): Promise<{ success: true } | { success: false; error: string }> {
  const auth = await authorizeProfileUpdate(profileId)
  if (auth.error) return auth.error

  const profileDoc = await auth.profileRef.get()
  const profile = profileDoc.data() as ProfileDataProps

  await db
    .collection('scheduling_configs')
    .doc(profileId)
    .collection('professionals')
    .doc(professionalId)
    .delete()

  revalidatePath('/dashboard/agendamento')
  revalidatePath(`/agendar/${profile.slug}`)
  return { success: true }
}
