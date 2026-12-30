import 'server-only'

import type { AsaasWebhookPayload } from '@/_types/asaas'
import type {
  SchedulingPlanKey,
  SchedulingPlanSubscription,
} from '@/_types/scheduling'
import { db } from '@/lib/firebase'
import { getSchedulingPlansConfig } from '@/lib/scheduling/plans-store'

const SCHEDULING_PREFIX = 'SCHEDULING:'

export function isSchedulingExternalReference(ref?: string | null): boolean {
  return Boolean(ref?.startsWith(SCHEDULING_PREFIX))
}

function parseSchedulingReference(
  ref?: string | null
): { profileId: string; planType: Exclude<SchedulingPlanKey, 'free'> } | null {
  if (!ref || !ref.startsWith(SCHEDULING_PREFIX)) return null

  const parts = ref.slice(SCHEDULING_PREFIX.length).split(':')
  if (parts.length !== 2) return null

  const [profileId, planType] = parts
  if (!profileId || (planType !== 'plus' && planType !== 'pro')) {
    return null
  }

  return { profileId, planType }
}

export async function handleSchedulingAsaasEvent(
  payload: AsaasWebhookPayload
): Promise<boolean> {
  const { event, payment, subscription } = payload
  const externalRef = payment?.externalReference ?? subscription?.externalReference
  const parsed = parseSchedulingReference(externalRef)

  if (!parsed) {
    console.error('[Scheduling Webhook] Invalid externalReference:', externalRef)
    return false
  }

  const { profileId, planType } = parsed
  const profileRef = db.collection('profiles').doc(profileId)
  const profileDoc = await profileRef.get()

  if (!profileDoc.exists) {
    console.error('[Scheduling Webhook] Profile not found:', profileId)
    return false
  }

  const now = Date.now()
  const plansMap = await getSchedulingPlansConfig()
  const planConfig = plansMap[planType]
  const months = planConfig?.durationMonths || 12

  if (
    event === 'PAYMENT_CONFIRMED' ||
    event === 'PAYMENT_RECEIVED' ||
    event === 'SUBSCRIPTION_PAYMENT_CONFIRMED' ||
    event === 'SUBSCRIPTION_PAYMENT_RECEIVED' ||
    event === 'SUBSCRIPTION_ACTIVATED'
  ) {
    const expiresDate = new Date()
    expiresDate.setMonth(expiresDate.getMonth() + months)

    const updatedPlan: SchedulingPlanSubscription = {
      planType,
      status: 'active',
      expiresAt: expiresDate.getTime(),
      asaasSubscriptionId:
        payment?.subscription ?? subscription?.id ?? undefined,
      updatedAt: now,
    }

    await profileRef.update({
      schedulingPlan: updatedPlan,
      updatedAt: now,
    })

    return true
  }

  if (
    event === 'PAYMENT_OVERDUE' ||
    event === 'SUBSCRIPTION_PAYMENT_OVERDUE'
  ) {
    await profileRef.update({
      'schedulingPlan.status': 'overdue',
      'schedulingPlan.updatedAt': now,
      updatedAt: now,
    })
    return true
  }

  if (
    event === 'PAYMENT_REFUNDED' ||
    event === 'PAYMENT_DELETED' ||
    event === 'SUBSCRIPTION_PAYMENT_REFUNDED' ||
    event === 'SUBSCRIPTION_PAYMENT_DELETED' ||
    event === 'PAYMENT_CHARGEBACK_REQUESTED' ||
    event === 'PAYMENT_CHARGEBACK_DISPUTE' ||
    event === 'PAYMENT_REPROVED_BY_RISK_ANALYSIS' ||
    event === 'SUBSCRIPTION_INACTIVATED' ||
    event === 'SUBSCRIPTION_DELETED'
  ) {
    const downgraded: SchedulingPlanSubscription = {
      planType: 'free',
      status: 'canceled',
      expiresAt: null,
      updatedAt: now,
    }

    await profileRef.update({
      schedulingPlan: downgraded,
      updatedAt: now,
    })
    return true
  }

  return true
}
