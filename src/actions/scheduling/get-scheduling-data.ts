'use server'

import { getServerSession } from 'next-auth/next'
import type { ProfileDataProps } from '@/_types/profile-data'
import type {
  AppointmentRecord,
  PublicAppointmentView,
  PublicSchedulingData,
  SchedulingConfig,
  SchedulingPlanDefinition,
  SchedulingPlansMap,
  SchedulingPlanSubscription,
  SchedulingProfessional,
  SchedulingService,
} from '@/_types/scheduling'
import { authorizeProfileUpdate } from '@/actions/_helpers/business.helper'
import { resolveActiveSchedulingPlanKey } from '@/configs/plans-scheduling'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/firebase'
import { getSchedulingPlansConfig } from '@/lib/scheduling/plans-store'

const DEFAULT_CONFIG_VALUES = {
  enabled: false,
  confirmationMode: 'manual' as const,
  minAdvanceMinutes: 60,
  maxAdvanceDays: 30,
  bufferMinutes: 0,
  cancellationPolicyHours: 2,
  customWhatsappMessage: '',
  blockedDates: [] as string[],
}

function buildDefaultConfig(
  profileId: string,
  slug: string,
  ownerId: string
): SchedulingConfig {
  return {
    profileId,
    slug,
    ownerId,
    ...DEFAULT_CONFIG_VALUES,
    updatedAt: Date.now(),
  }
}

export async function getPublicSchedulingDataBySlug(
  slug: string
): Promise<PublicSchedulingData | null> {
  if (!slug || slug.length > 120) return null

  const profileSnap = await db
    .collection('profiles')
    .where('slug', '==', slug)
    .limit(1)
    .get()

  if (profileSnap.empty) return null

  const profileDoc = profileSnap.docs[0]
  const profile = profileDoc.data() as ProfileDataProps
  const profileId = profileDoc.id

  const [configDoc, servicesSnap, professionalsSnap, plansMap] =
    await Promise.all([
      db.collection('scheduling_configs').doc(profileId).get(),
      db
        .collection('scheduling_configs')
        .doc(profileId)
        .collection('services')
        .where('isActive', '==', true)
        .get(),
      db
        .collection('scheduling_configs')
        .doc(profileId)
        .collection('professionals')
        .where('isActive', '==', true)
        .get(),
      getSchedulingPlansConfig(),
    ])

  const planKey = resolveActiveSchedulingPlanKey(profile.schedulingPlan)
  const plan = plansMap[planKey]

  const configData = configDoc.exists
    ? (configDoc.data() as Partial<SchedulingConfig>)
    : undefined

  const enabled = Boolean(configData?.enabled && profile.schedulingEnabled)

  const services: SchedulingService[] = servicesSnap.docs
    .map(doc => ({
      ...(doc.data() as Omit<SchedulingService, 'id'>),
      id: doc.id,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  const professionals: SchedulingProfessional[] = professionalsSnap.docs
    .map(doc => ({
      ...(doc.data() as Omit<SchedulingProfessional, 'id'>),
      id: doc.id,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  const whatsappPhone =
    profile.businessPhones?.find(p => p.isWhatsapp || p.isOnlyWhatsapp)?.phone ||
    profile.businessPhones?.[0]?.phone

  return {
    profileId,
    slug: profile.slug,
    businessName: profile.name,
    businessPhone: whatsappPhone,
    logoImageUrl: profile.logoImageUrl,
    coverImageUrl: profile.coverImageUrl,
    enabled,
    confirmationMode: plan.features.autoConfirmation
      ? (configData?.confirmationMode ?? 'manual')
      : 'manual',
    minAdvanceMinutes: configData?.minAdvanceMinutes ?? 60,
    maxAdvanceDays: configData?.maxAdvanceDays ?? 30,
    bufferMinutes: plan.features.customBuffer
      ? (configData?.bufferMinutes ?? 0)
      : 0,
    cancellationPolicyHours: configData?.cancellationPolicyHours ?? 2,
    customWhatsappMessage: plan.features.customWhatsappMessage
      ? (configData?.customWhatsappMessage ?? '')
      : '',
    blockedDates: plan.features.blockedDates
      ? (configData?.blockedDates ?? [])
      : [],
    services,
    professionals,
    plan,
  }
}

export interface SchedulableProfileSummary {
  id: string
  name: string
  slug: string
  schedulingEnabled: boolean
  schedulingPlan?: SchedulingPlanSubscription
}

export async function getUserSchedulableProfiles(): Promise<
  SchedulableProfileSummary[]
> {
  const session = await getServerSession(authOptions)
  const userId = session?.user?.id
  if (!userId) return []

  const ownedSnap = await db
    .collection('profiles')
    .where('userId', '==', userId)
    .get()

  return ownedSnap.docs
    .map(doc => {
      const data = doc.data() as ProfileDataProps
      return {
        id: doc.id,
        name: data.name,
        slug: data.slug,
        schedulingEnabled: Boolean(data.schedulingEnabled),
        schedulingPlan: data.schedulingPlan,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

export interface OwnerSchedulingDashboardData {
  profile: {
    id: string
    name: string
    slug: string
    schedulingEnabled: boolean
    schedulingPlan?: SchedulingPlanSubscription
  }
  config: SchedulingConfig
  services: SchedulingService[]
  professionals: SchedulingProfessional[]
  appointments: PublicAppointmentView[]
  monthlyAppointmentsCount: number
  activePlan: SchedulingPlanDefinition
  plansMap: SchedulingPlansMap
}

export async function getOwnerSchedulingDashboardData(
  profileId: string
): Promise<
  | { success: true; data: OwnerSchedulingDashboardData }
  | { success: false; error: string }
> {
  const auth = await authorizeProfileUpdate(profileId)
  if (auth.error) return auth.error

  const profileDoc = await auth.profileRef.get()
  const profile = profileDoc.data() as ProfileDataProps

  const now = new Date()
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const [configDoc, servicesSnap, professionalsSnap, appointmentsSnap, plansMap] =
    await Promise.all([
      db.collection('scheduling_configs').doc(profileId).get(),
      db
        .collection('scheduling_configs')
        .doc(profileId)
        .collection('services')
        .get(),
      db
        .collection('scheduling_configs')
        .doc(profileId)
        .collection('professionals')
        .get(),
      db
        .collection('appointments')
        .where('profileId', '==', profileId)
        .limit(200)
        .get(),
      getSchedulingPlansConfig(),
    ])

  const planKey = resolveActiveSchedulingPlanKey(profile.schedulingPlan)
  const activePlan = plansMap[planKey]

  const config: SchedulingConfig = configDoc.exists
    ? {
        ...buildDefaultConfig(profileId, profile.slug, profile.userId),
        ...(configDoc.data() as Partial<SchedulingConfig>),
        profileId,
        slug: profile.slug,
      }
    : buildDefaultConfig(profileId, profile.slug, profile.userId)

  const services: SchedulingService[] = servicesSnap.docs
    .map(doc => ({
      ...(doc.data() as Omit<SchedulingService, 'id'>),
      id: doc.id,
    }))
    .sort((a, b) => b.createdAt - a.createdAt)

  const professionals: SchedulingProfessional[] = professionalsSnap.docs
    .map(doc => ({
      ...(doc.data() as Omit<SchedulingProfessional, 'id'>),
      id: doc.id,
    }))
    .sort((a, b) => b.createdAt - a.createdAt)

  const appointments: PublicAppointmentView[] = appointmentsSnap.docs
    .map(doc => {
      const { manageTokenHash: _hidden, ...rest } = doc.data() as AppointmentRecord
      return {
        ...rest,
        id: doc.id,
      }
    })
    .sort((a, b) => b.startAt - a.startAt)

  const monthlyAppointmentsCount = appointments.filter(
    appt => appt.date.startsWith(monthPrefix) && appt.status !== 'canceled'
  ).length

  return {
    success: true,
    data: {
      profile: {
        id: profileId,
        name: profile.name,
        slug: profile.slug,
        schedulingEnabled: Boolean(profile.schedulingEnabled),
        schedulingPlan: profile.schedulingPlan,
      },
      config,
      services,
      professionals,
      appointments,
      monthlyAppointmentsCount,
      activePlan,
      plansMap,
    },
  }
}
