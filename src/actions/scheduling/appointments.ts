'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { z } from 'zod'
import type { ProfileDataProps } from '@/_types/profile-data'
import type {
  AppointmentRecord,
  AppointmentStatus,
  PublicAppointmentView,
  SchedulingConfig,
  SchedulingProfessional,
  SchedulingService,
} from '@/_types/scheduling'
import { authorizeProfileUpdate } from '@/actions/_helpers/business.helper'
import {
  isWithinPlanLimit,
  resolveActiveSchedulingPlanKey,
} from '@/configs/plans-scheduling'
import { db } from '@/lib/firebase'
import { getSchedulingPlansConfig } from '@/lib/scheduling/plans-store'
import { checkBookingRateLimit } from '@/lib/scheduling/rate-limit'
import {
  type BusyInterval,
  computeAvailableSlots,
  dateTimeToEpochMs,
  formatMinutesToTime,
  hasIntervalConflict,
  isValidDateString,
  parseTimeToMinutes,
} from '@/lib/scheduling/slots'
import {
  generateManageToken,
  hashManageToken,
  verifyManageToken,
} from '@/lib/scheduling/token'
import { buildWhatsAppBookingLink } from '@/lib/scheduling/whatsapp'
import { sanitizePlainText } from '@/lib/scheduling/sanitize'

const slotsQuerySchema = z.object({
  slug: z.string().min(1).max(120),
  professionalId: z.string().min(1).max(80),
  serviceId: z.string().min(1).max(80),
  date: z.string().refine(isValidDateString, 'Data inválida'),
})

export async function getAvailableSlotsAction(
  input: z.infer<typeof slotsQuerySchema>
): Promise<{ success: true; slots: string[] } | { success: false; error: string }> {
  const parsed = slotsQuerySchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: 'Parâmetros inválidos' }
  }

  const { slug, professionalId, serviceId, date } = parsed.data

  const profileSnap = await db
    .collection('profiles')
    .where('slug', '==', slug)
    .limit(1)
    .get()

  if (profileSnap.empty) {
    return { success: false, error: 'Empresa não encontrada' }
  }

  const profileDoc = profileSnap.docs[0]
  const profileId = profileDoc.id
  const profile = profileDoc.data() as ProfileDataProps

  const [configDoc, profDoc, serviceDoc, apptsSnap, plansMap] =
    await Promise.all([
      db.collection('scheduling_configs').doc(profileId).get(),
      db
        .collection('scheduling_configs')
        .doc(profileId)
        .collection('professionals')
        .doc(professionalId)
        .get(),
      db
        .collection('scheduling_configs')
        .doc(profileId)
        .collection('services')
        .doc(serviceId)
        .get(),
      db
        .collection('appointments')
        .where('profileId', '==', profileId)
        .where('professionalId', '==', professionalId)
        .where('date', '==', date)
        .get(),
      getSchedulingPlansConfig(),
    ])

  if (!configDoc.exists || !profDoc.exists || !serviceDoc.exists) {
    return { success: false, error: 'Agenda indisponível' }
  }

  const config = configDoc.data() as SchedulingConfig
  const professional = profDoc.data() as SchedulingProfessional
  const service = serviceDoc.data() as SchedulingService

  if (!config.enabled || !profile.schedulingEnabled || !professional.isActive || !service.isActive) {
    return { success: true, slots: [] }
  }

  const planKey = resolveActiveSchedulingPlanKey(profile.schedulingPlan)
  const plan = plansMap[planKey]

  const busyIntervals: BusyInterval[] = []
  for (const doc of apptsSnap.docs) {
    const appt = doc.data() as AppointmentRecord
    if (appt.status === 'canceled') continue
    const startMinutes = parseTimeToMinutes(appt.startTime)
    const endMinutes = parseTimeToMinutes(appt.endTime)
    if (startMinutes !== null && endMinutes !== null) {
      busyIntervals.push({ startMinutes, endMinutes })
    }
  }

  const slots = computeAvailableSlots({
    date,
    weeklySchedule: professional.weeklySchedule,
    blockedDates: plan.features.blockedDates ? config.blockedDates : [],
    serviceDurationMinutes: service.durationMinutes,
    bufferMinutes: plan.features.customBuffer ? config.bufferMinutes : 0,
    minAdvanceMinutes: config.minAdvanceMinutes,
    maxAdvanceDays: config.maxAdvanceDays,
    existingBusyIntervals: busyIntervals,
    allowMultipleShifts: plan.features.multipleShiftsPerDay,
  })

  return { success: true, slots }
}

const createAppointmentSchema = z.object({
  slug: z.string().min(1).max(120),
  professionalId: z.string().min(1).max(80),
  serviceId: z.string().min(1).max(80),
  date: z.string().refine(isValidDateString, 'Data inválida'),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Horário inválido'),
  customerName: z.string().trim().min(2, 'Informe seu nome completo').max(100),
  customerPhone: z
    .string()
    .trim()
    .refine(v => v.replace(/\D/g, '').length >= 10, 'Informe um WhatsApp válido'),
  customerEmail: z
    .string()
    .trim()
    .email('E-mail inválido')
    .optional()
    .or(z.literal('')),
  notes: z.string().trim().max(300).optional().default(''),
  // Hidden honeypot field to silently reject automated bots.
  website: z.string().max(100).optional().default(''),
})

export type CreatePublicAppointmentInput = z.infer<
  typeof createAppointmentSchema
>

export async function createPublicAppointmentAction(
  input: CreatePublicAppointmentInput
): Promise<
  | {
      success: true
      appointment: PublicAppointmentView
      manageToken: string
      whatsappUrl: string | null
    }
  | { success: false; error: string }
> {
  const parsed = createAppointmentSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Dados inválidos',
    }
  }

  const data = parsed.data
  if (data.website.trim().length > 0) {
    return { success: false, error: 'Solicitação rejeitada' }
  }

  const hdrs = await headers()
  const ip =
    hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    hdrs.get('x-real-ip') ||
    'unknown'

  const rate = checkBookingRateLimit(`booking:${ip}:${data.slug}`)
  if (!rate.allowed) {
    return {
      success: false,
      error: 'Muitas tentativas em sequência. Aguarde alguns minutos e tente novamente.',
    }
  }

  const profileSnap = await db
    .collection('profiles')
    .where('slug', '==', data.slug)
    .limit(1)
    .get()

  if (profileSnap.empty) {
    return { success: false, error: 'Empresa não encontrada' }
  }

  const profileDoc = profileSnap.docs[0]
  const profileId = profileDoc.id
  const profile = profileDoc.data() as ProfileDataProps

  const [configDoc, profDoc, serviceDoc, plansMap] = await Promise.all([
    db.collection('scheduling_configs').doc(profileId).get(),
    db
      .collection('scheduling_configs')
      .doc(profileId)
      .collection('professionals')
      .doc(data.professionalId)
      .get(),
    db
      .collection('scheduling_configs')
      .doc(profileId)
      .collection('services')
      .doc(data.serviceId)
      .get(),
    getSchedulingPlansConfig(),
  ])

  if (!configDoc.exists || !profDoc.exists || !serviceDoc.exists) {
    return { success: false, error: 'Agenda indisponível' }
  }

  const config = configDoc.data() as SchedulingConfig
  const professional = profDoc.data() as SchedulingProfessional
  const service = serviceDoc.data() as SchedulingService

  if (
    !config.enabled ||
    !profile.schedulingEnabled ||
    !professional.isActive ||
    !service.isActive
  ) {
    return { success: false, error: 'Este estabelecimento não está aceitando agendamentos no momento.' }
  }

  const planKey = resolveActiveSchedulingPlanKey(profile.schedulingPlan)
  const plan = plansMap[planKey]

  // Check monthly appointment quota for limited plans.
  if (plan.limits.maxMonthlyAppointments !== -1) {
    const monthPrefix = data.date.slice(0, 7)
    const monthSnap = await db
      .collection('appointments')
      .where('profileId', '==', profileId)
      .where('date', '>=', `${monthPrefix}-01`)
      .where('date', '<=', `${monthPrefix}-31`)
      .get()

    const activeCount = monthSnap.docs.filter(
      doc => (doc.data() as AppointmentRecord).status !== 'canceled'
    ).length

    if (!isWithinPlanLimit(activeCount, plan.limits.maxMonthlyAppointments)) {
      return {
        success: false,
        error: 'Este estabelecimento atingiu o limite de agendamentos deste mês.',
      }
    }
  }

  const startMinutes = parseTimeToMinutes(data.startTime)
  if (startMinutes === null) {
    return { success: false, error: 'Horário inválido' }
  }

  const endMinutes = startMinutes + service.durationMinutes
  const endTime = formatMinutesToTime(endMinutes)
  const startAt = dateTimeToEpochMs(data.date, data.startTime)
  const endAt = dateTimeToEpochMs(data.date, endTime)
  const bufferMinutes = plan.features.customBuffer ? config.bufferMinutes : 0

  const { token: manageToken, tokenHash: manageTokenHash } = generateManageToken()
  const now = Date.now()
  const status: AppointmentStatus =
    plan.features.autoConfirmation && config.confirmationMode === 'auto'
      ? 'confirmed'
      : 'pending'

  const newAppointmentRef = db.collection('appointments').doc()
  const record: AppointmentRecord = {
    id: newAppointmentRef.id,
    profileId,
    profileSlug: profile.slug,
    professionalId: profDoc.id,
    professionalName: professional.name,
    serviceId: serviceDoc.id,
    serviceName: service.name,
    serviceDurationMinutes: service.durationMinutes,
    servicePriceCents: service.priceCents ?? null,
    date: data.date,
    startTime: data.startTime,
    endTime,
    startAt,
    endAt,
    customerName: sanitizePlainText(data.customerName, 100),
    customerPhone: data.customerPhone.replace(/\D/g, '').slice(0, 15),
    customerEmail: data.customerEmail ? data.customerEmail.trim().toLowerCase() : undefined,
    notes: data.notes ? sanitizePlainText(data.notes, 300) : undefined,
    status,
    manageTokenHash,
    createdAt: now,
    updatedAt: now,
  }

  try {
    // Atomic transaction guarantees zero double-booking for the same professional and date.
    await db.runTransaction(async tx => {
      const sameDayQuery = db
        .collection('appointments')
        .where('profileId', '==', profileId)
        .where('professionalId', '==', profDoc.id)
        .where('date', '==', data.date)

      const existingSnap = await tx.get(sameDayQuery)
      const busyIntervals: BusyInterval[] = []

      for (const doc of existingSnap.docs) {
        const existing = doc.data() as AppointmentRecord
        if (existing.status === 'canceled') continue
        const s = parseTimeToMinutes(existing.startTime)
        const e = parseTimeToMinutes(existing.endTime)
        if (s !== null && e !== null) {
          busyIntervals.push({ startMinutes: s, endMinutes: e })
        }
      }

      const validSlots = computeAvailableSlots({
        date: data.date,
        weeklySchedule: professional.weeklySchedule,
        blockedDates: plan.features.blockedDates ? config.blockedDates : [],
        serviceDurationMinutes: service.durationMinutes,
        bufferMinutes,
        minAdvanceMinutes: config.minAdvanceMinutes,
        maxAdvanceDays: config.maxAdvanceDays,
        existingBusyIntervals: busyIntervals,
        allowMultipleShifts: plan.features.multipleShiftsPerDay,
        nowMs: now,
      })

      if (!validSlots.includes(data.startTime)) {
        throw new Error('SLOT_UNAVAILABLE')
      }

      const hasConflict = busyIntervals.some(busy =>
        hasIntervalConflict(
          startMinutes,
          endMinutes + bufferMinutes,
          busy.startMinutes,
          busy.endMinutes + bufferMinutes
        )
      )

      if (hasConflict) {
        throw new Error('SLOT_UNAVAILABLE')
      }

      tx.set(newAppointmentRef, record)
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'SLOT_UNAVAILABLE') {
      return {
        success: false,
        error: 'Este horário acabou de ser reservado. Por favor, escolha outro horário.',
      }
    }
    console.error('[Scheduling] Transaction failed:', error)
    return {
      success: false,
      error: 'Não foi possível concluir o agendamento. Tente novamente.',
    }
  }

  const businessPhone =
    profile.businessPhones?.find(p => p.isWhatsapp || p.isOnlyWhatsapp)?.phone ||
    profile.businessPhones?.[0]?.phone

  const whatsappUrl = businessPhone
    ? buildWhatsAppBookingLink({
        phone: businessPhone,
        businessName: profile.name,
        serviceName: service.name,
        professionalName: professional.name,
        date: data.date,
        startTime: data.startTime,
        customerName: record.customerName,
        customTemplate: plan.features.customWhatsappMessage
          ? config.customWhatsappMessage
          : undefined,
      })
    : null

  revalidatePath('/dashboard/agendamento')

  const { manageTokenHash: _hidden, ...publicView } = record
  return {
    success: true,
    appointment: publicView,
    manageToken,
    whatsappUrl,
  }
}

export async function getAppointmentByTokenAction(params: {
  slug: string
  token: string
}): Promise<
  | {
      success: true
      appointment: PublicAppointmentView
      businessName: string
      businessPhone?: string
      cancellationPolicyHours: number
    }
  | { success: false; error: string }
> {
  if (!params.slug || !params.token || params.token.length !== 64) {
    return { success: false, error: 'Link de agendamento inválido' }
  }

  const tokenHash = hashManageToken(params.token)
  const snap = await db
    .collection('appointments')
    .where('manageTokenHash', '==', tokenHash)
    .where('profileSlug', '==', params.slug)
    .limit(1)
    .get()

  if (snap.empty) {
    return { success: false, error: 'Agendamento não encontrado' }
  }

  const doc = snap.docs[0]
  const record = doc.data() as AppointmentRecord

  if (!verifyManageToken(params.token, record.manageTokenHash)) {
    return { success: false, error: 'Link de agendamento inválido' }
  }

  const [profileDoc, configDoc] = await Promise.all([
    db.collection('profiles').doc(record.profileId).get(),
    db.collection('scheduling_configs').doc(record.profileId).get(),
  ])

  const profile = profileDoc.data() as ProfileDataProps | undefined
  const config = configDoc.data() as SchedulingConfig | undefined
  const businessPhone =
    profile?.businessPhones?.find(p => p.isWhatsapp || p.isOnlyWhatsapp)?.phone ||
    profile?.businessPhones?.[0]?.phone

  const { manageTokenHash: _hidden, ...publicView } = record
  return {
    success: true,
    appointment: { ...publicView, id: doc.id },
    businessName: profile?.name || params.slug,
    businessPhone,
    cancellationPolicyHours: config?.cancellationPolicyHours ?? 2,
  }
}

export async function cancelAppointmentByTokenAction(params: {
  slug: string
  token: string
}): Promise<{ success: true } | { success: false; error: string }> {
  if (!params.slug || !params.token || params.token.length !== 64) {
    return { success: false, error: 'Link inválido' }
  }

  const tokenHash = hashManageToken(params.token)
  const snap = await db
    .collection('appointments')
    .where('manageTokenHash', '==', tokenHash)
    .where('profileSlug', '==', params.slug)
    .limit(1)
    .get()

  if (snap.empty) {
    return { success: false, error: 'Agendamento não encontrado' }
  }

  const doc = snap.docs[0]
  const record = doc.data() as AppointmentRecord

  if (!verifyManageToken(params.token, record.manageTokenHash)) {
    return { success: false, error: 'Link inválido' }
  }

  if (record.status === 'canceled') {
    return { success: true }
  }

  if (record.status === 'completed' || record.status === 'no_show') {
    return { success: false, error: 'Este agendamento já foi finalizado.' }
  }

  const configDoc = await db
    .collection('scheduling_configs')
    .doc(record.profileId)
    .get()
  const policyHours =
    (configDoc.data() as SchedulingConfig | undefined)?.cancellationPolicyHours ??
    2

  const minCancelLimit = record.startAt - policyHours * 60 * 60_000
  if (Date.now() > minCancelLimit) {
    return {
      success: false,
      error: `Cancelamentos online são permitidos com até ${policyHours}h de antecedência. Entre em contato pelo WhatsApp.`,
    }
  }

  const now = Date.now()
  await doc.ref.update({
    status: 'canceled',
    canceledAt: now,
    canceledBy: 'customer',
    updatedAt: now,
  })

  revalidatePath('/dashboard/agendamento')
  return { success: true }
}

const updateStatusSchema = z.object({
  profileId: z.string().min(1),
  appointmentId: z.string().min(1),
  status: z.enum(['pending', 'confirmed', 'canceled', 'completed', 'no_show']),
})

export async function updateAppointmentStatusAction(
  input: z.infer<typeof updateStatusSchema>
): Promise<{ success: true } | { success: false; error: string }> {
  const parsed = updateStatusSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: 'Dados inválidos' }
  }

  const { profileId, appointmentId, status } = parsed.data
  const auth = await authorizeProfileUpdate(profileId)
  if (auth.error) return auth.error

  const apptRef = db.collection('appointments').doc(appointmentId)
  const apptDoc = await apptRef.get()

  if (!apptDoc.exists) {
    return { success: false, error: 'Agendamento não encontrado' }
  }

  const record = apptDoc.data() as AppointmentRecord
  // Anti-IDOR: ensure appointment strictly belongs to the authorized profile.
  if (record.profileId !== profileId) {
    return { success: false, error: 'Acesso negado' }
  }

  const now = Date.now()
  await apptRef.update({
    status,
    updatedAt: now,
    ...(status === 'canceled' ? { canceledAt: now, canceledBy: 'owner' } : {}),
  })

  revalidatePath('/dashboard/agendamento')
  return { success: true }
}
