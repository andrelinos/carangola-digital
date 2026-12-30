'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import type { ProfileDataProps } from '@/_types/profile-data'
import type { SchedulingConfig } from '@/_types/scheduling'
import { authorizeProfileUpdate } from '@/actions/_helpers/business.helper'
import { resolveActiveSchedulingPlanKey } from '@/configs/plans-scheduling'
import { db } from '@/lib/firebase'
import { getSchedulingPlansConfig } from '@/lib/scheduling/plans-store'
import { isValidDateString } from '@/lib/scheduling/slots'
import { sanitizePlainText } from '@/lib/scheduling/sanitize'

const configInputSchema = z.object({
  profileId: z.string().min(1),
  enabled: z.boolean(),
  confirmationMode: z.enum(['manual', 'auto']),
  minAdvanceMinutes: z.number().int().min(0).max(10080),
  maxAdvanceDays: z.number().int().min(1).max(180),
  bufferMinutes: z.number().int().min(0).max(120),
  cancellationPolicyHours: z.number().int().min(0).max(168),
  customWhatsappMessage: z.string().max(400).optional().default(''),
  blockedDates: z
    .array(z.string().refine(isValidDateString, 'Invalid date'))
    .max(60)
    .optional()
    .default([]),
})

export type SaveSchedulingConfigInput = z.infer<typeof configInputSchema>

export async function saveSchedulingConfigAction(
  input: SaveSchedulingConfigInput
): Promise<
  { success: true; config: SchedulingConfig } | { success: false; error: string }
> {
  const parsed = configInputSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Configuração inválida',
    }
  }

  const data = parsed.data
  const auth = await authorizeProfileUpdate(data.profileId)
  if (auth.error) return auth.error

  const [profileDoc, plansMap] = await Promise.all([
    auth.profileRef.get(),
    getSchedulingPlansConfig(),
  ])

  const profile = profileDoc.data() as ProfileDataProps
  const planKey = resolveActiveSchedulingPlanKey(profile.schedulingPlan)
  const plan = plansMap[planKey]

  // Enforce plan feature gates strictly on the server.
  const effectiveConfirmationMode = plan.features.autoConfirmation
    ? data.confirmationMode
    : 'manual'
  const effectiveBufferMinutes = plan.features.customBuffer
    ? data.bufferMinutes
    : 0
  const effectiveBlockedDates = plan.features.blockedDates
    ? Array.from(new Set(data.blockedDates)).sort()
    : []
  const effectiveCustomWhatsappMessage = plan.features.customWhatsappMessage
    ? sanitizePlainText(data.customWhatsappMessage, 400)
    : ''

  const config: SchedulingConfig = {
    profileId: data.profileId,
    slug: profile.slug,
    ownerId: profile.userId,
    enabled: data.enabled,
    confirmationMode: effectiveConfirmationMode,
    minAdvanceMinutes: data.minAdvanceMinutes,
    maxAdvanceDays: data.maxAdvanceDays,
    bufferMinutes: effectiveBufferMinutes,
    cancellationPolicyHours: data.cancellationPolicyHours,
    customWhatsappMessage: effectiveCustomWhatsappMessage,
    blockedDates: effectiveBlockedDates,
    updatedAt: Date.now(),
  }

  await Promise.all([
    db.collection('scheduling_configs').doc(data.profileId).set(config, {
      merge: true,
    }),
    auth.profileRef.update({
      schedulingEnabled: data.enabled,
      updatedAt: Date.now(),
    }),
  ])

  revalidatePath('/dashboard/agendamento')
  revalidatePath(`/business/${profile.slug}`)
  revalidatePath(`/agendar/${profile.slug}`)

  return { success: true, config }
}
