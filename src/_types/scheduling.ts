export type SchedulingPlanKey = 'free' | 'plus' | 'pro'

export type SchedulingSubscriptionStatus =
  | 'active'
  | 'pending'
  | 'overdue'
  | 'canceled'

export interface SchedulingPlanFeatures {
  autoConfirmation: boolean
  blockedDates: boolean
  customBuffer: boolean
  multipleShiftsPerDay: boolean
  customWhatsappMessage: boolean
  analytics: boolean
  onlineBadge: boolean
}

export interface SchedulingPlanLimits {
  // -1 means unlimited
  maxProfessionals: number
  maxServices: number
  maxMonthlyAppointments: number
}

export interface SchedulingPlanDefinition {
  key: SchedulingPlanKey
  title: string
  description: string
  tag?: string
  popular: boolean
  // Price in cents (e.g. 2990 = R$ 29,90)
  priceCents: number
  durationMonths: number
  limits: SchedulingPlanLimits
  features: SchedulingPlanFeatures
}

export type SchedulingPlansMap = Record<
  SchedulingPlanKey,
  SchedulingPlanDefinition
>

export interface SchedulingPlanSubscription {
  planType: SchedulingPlanKey
  status: SchedulingSubscriptionStatus
  expiresAt: number | null
  asaasSubscriptionId?: string
  updatedAt: number
}

export type SchedulingConfirmationMode = 'manual' | 'auto'

export interface TimeShift {
  start: string // HH:mm
  end: string // HH:mm
}

export type DayOfWeekKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday'

export interface DayAvailability {
  enabled: boolean
  shifts: TimeShift[]
}

export type WeeklyAvailability = Record<DayOfWeekKey, DayAvailability>

export interface SchedulingConfig {
  profileId: string
  slug: string
  ownerId: string
  enabled: boolean
  confirmationMode: SchedulingConfirmationMode
  minAdvanceMinutes: number
  maxAdvanceDays: number
  bufferMinutes: number
  cancellationPolicyHours: number
  customWhatsappMessage: string
  blockedDates: string[] // YYYY-MM-DD
  updatedAt: number
}

export interface SchedulingService {
  id: string
  name: string
  description?: string
  durationMinutes: number
  priceCents?: number | null
  isActive: boolean
  createdAt: number
  updatedAt: number
}

export interface SchedulingProfessional {
  id: string
  name: string
  role?: string
  isActive: boolean
  weeklySchedule: WeeklyAvailability
  serviceIds: string[]
  createdAt: number
  updatedAt: number
}

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'canceled'
  | 'completed'
  | 'no_show'

export interface AppointmentRecord {
  id: string
  profileId: string
  profileSlug: string
  professionalId: string
  professionalName: string
  serviceId: string
  serviceName: string
  serviceDurationMinutes: number
  servicePriceCents?: number | null
  date: string // YYYY-MM-DD
  startTime: string // HH:mm
  endTime: string // HH:mm
  startAt: number
  endAt: number
  customerName: string
  customerPhone: string
  customerEmail?: string
  notes?: string
  status: AppointmentStatus
  manageTokenHash: string
  createdAt: number
  updatedAt: number
  canceledAt?: number
  canceledBy?: 'customer' | 'owner'
}

export type PublicAppointmentView = Omit<AppointmentRecord, 'manageTokenHash'>

export interface PublicSchedulingData {
  profileId: string
  slug: string
  businessName: string
  businessPhone?: string
  logoImageUrl?: string
  coverImageUrl?: string
  enabled: boolean
  confirmationMode: SchedulingConfirmationMode
  minAdvanceMinutes: number
  maxAdvanceDays: number
  bufferMinutes: number
  cancellationPolicyHours: number
  customWhatsappMessage: string
  blockedDates: string[]
  services: SchedulingService[]
  professionals: SchedulingProfessional[]
  plan: SchedulingPlanDefinition
}
