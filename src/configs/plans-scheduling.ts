import { z } from 'zod'
import type {
  SchedulingPlanDefinition,
  SchedulingPlanKey,
  SchedulingPlansMap,
  SchedulingPlanSubscription,
  WeeklyAvailability,
} from '@/_types/scheduling'

export const SCHEDULING_PLAN_KEYS: readonly SchedulingPlanKey[] = [
  'free',
  'plus',
  'pro',
] as const

export const DEFAULT_SCHEDULING_PLANS: SchedulingPlansMap = {
  free: {
    key: 'free',
    title: 'Essencial',
    description: 'Tudo o que você precisa para organizar sua agenda online.',
    popular: false,
    priceCents: 0,
    durationMonths: 0,
    limits: {
      maxProfessionals: 1,
      maxServices: 3,
      maxMonthlyAppointments: 30,
    },
    features: {
      autoConfirmation: false,
      blockedDates: false,
      customBuffer: false,
      multipleShiftsPerDay: false,
      customWhatsappMessage: false,
      analytics: false,
      onlineBadge: false,
    },
  },
  plus: {
    key: 'plus',
    title: 'Plus',
    description: 'Mais agendas, mais horários e controle completo do seu dia.',
    tag: 'POPULAR',
    popular: true,
    priceCents: 2990,
    durationMonths: 12,
    limits: {
      maxProfessionals: 3,
      maxServices: 15,
      maxMonthlyAppointments: 300,
    },
    features: {
      autoConfirmation: true,
      blockedDates: true,
      customBuffer: true,
      multipleShiftsPerDay: false,
      customWhatsappMessage: false,
      analytics: false,
      onlineBadge: false,
    },
  },
  pro: {
    key: 'pro',
    title: 'Pro',
    description: 'Gestão completa sem limites para equipes e alto volume.',
    tag: 'PROFISSIONAL',
    popular: false,
    priceCents: 4990,
    durationMonths: 12,
    limits: {
      maxProfessionals: -1,
      maxServices: -1,
      maxMonthlyAppointments: -1,
    },
    features: {
      autoConfirmation: true,
      blockedDates: true,
      customBuffer: true,
      multipleShiftsPerDay: true,
      customWhatsappMessage: true,
      analytics: true,
      onlineBadge: true,
    },
  },
}

const limitSchema = z.number().int().min(-1).max(100000)

export const schedulingPlanDefinitionSchema = z.object({
  key: z.enum(['free', 'plus', 'pro']),
  title: z.string().trim().min(2).max(40),
  description: z.string().trim().min(4).max(160),
  tag: z.string().trim().max(30).optional(),
  popular: z.boolean(),
  priceCents: z.number().int().min(0).max(10000000),
  durationMonths: z.number().int().min(0).max(36),
  limits: z.object({
    maxProfessionals: limitSchema,
    maxServices: limitSchema,
    maxMonthlyAppointments: limitSchema,
  }),
  features: z.object({
    autoConfirmation: z.boolean(),
    blockedDates: z.boolean(),
    customBuffer: z.boolean(),
    multipleShiftsPerDay: z.boolean(),
    customWhatsappMessage: z.boolean(),
    analytics: z.boolean(),
    onlineBadge: z.boolean(),
  }),
})

export const schedulingPlansConfigSchema = z.object({
  free: schedulingPlanDefinitionSchema.refine(
    p => p.key === 'free' && p.priceCents === 0,
    { message: 'Free plan must have price 0' }
  ),
  plus: schedulingPlanDefinitionSchema.refine(
    p => p.key === 'plus' && p.priceCents > 0,
    { message: 'Plus plan must have positive price' }
  ),
  pro: schedulingPlanDefinitionSchema.refine(
    p => p.key === 'pro' && p.priceCents > 0,
    { message: 'Pro plan must have positive price' }
  ),
})

export function resolveActiveSchedulingPlanKey(
  subscription?: SchedulingPlanSubscription | null,
  now = Date.now()
): SchedulingPlanKey {
  if (!subscription || subscription.planType === 'free') {
    return 'free'
  }

  if (subscription.status !== 'active') {
    return 'free'
  }

  if (
    subscription.expiresAt !== null &&
    Number.isFinite(subscription.expiresAt) &&
    subscription.expiresAt < now
  ) {
    return 'free'
  }

  return subscription.planType
}

export function isWithinPlanLimit(currentCount: number, limit: number): boolean {
  if (limit === -1) return true
  return currentCount < limit
}

export function formatPlanLimit(limit: number): string {
  return limit === -1 ? 'Ilimitado' : String(limit)
}

export function formatCentsBRL(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100)
}

export function getSchedulingPlanList(
  plans: SchedulingPlansMap
): SchedulingPlanDefinition[] {
  return [plans.free, plans.plus, plans.pro]
}

export const DEFAULT_WEEKLY_SCHEDULE: WeeklyAvailability = {
  monday: { enabled: true, shifts: [{ start: '09:00', end: '18:00' }] },
  tuesday: { enabled: true, shifts: [{ start: '09:00', end: '18:00' }] },
  wednesday: { enabled: true, shifts: [{ start: '09:00', end: '18:00' }] },
  thursday: { enabled: true, shifts: [{ start: '09:00', end: '18:00' }] },
  friday: { enabled: true, shifts: [{ start: '09:00', end: '18:00' }] },
  saturday: { enabled: true, shifts: [{ start: '09:00', end: '13:00' }] },
  sunday: { enabled: false, shifts: [] },
}
