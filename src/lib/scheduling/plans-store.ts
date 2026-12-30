import 'server-only'

import type { SchedulingPlansMap } from '@/_types/scheduling'
import {
  DEFAULT_SCHEDULING_PLANS,
  schedulingPlansConfigSchema,
} from '@/configs/plans-scheduling'
import { db } from '@/lib/firebase'

const SETTINGS_COLLECTION = 'platform_settings'
const SCHEDULING_PLANS_DOC = 'scheduling_plans'
const CACHE_TTL_MS = 60_000

let cachedPlans: { data: SchedulingPlansMap; expiresAt: number } | null = null

export function invalidateSchedulingPlansCache() {
  cachedPlans = null
}

// Loads admin-configured scheduling plans from Firestore with safe fallback to defaults.
export async function getSchedulingPlansConfig(): Promise<SchedulingPlansMap> {
  const now = Date.now()
  if (cachedPlans && cachedPlans.expiresAt > now) {
    return cachedPlans.data
  }

  try {
    const snap = await db
      .collection(SETTINGS_COLLECTION)
      .doc(SCHEDULING_PLANS_DOC)
      .get()

    if (!snap.exists) {
      cachedPlans = {
        data: DEFAULT_SCHEDULING_PLANS,
        expiresAt: now + CACHE_TTL_MS,
      }
      return DEFAULT_SCHEDULING_PLANS
    }

    const raw = snap.data() as { plans?: unknown } | undefined
    const parsed = schedulingPlansConfigSchema.safeParse(raw?.plans)

    if (!parsed.success) {
      cachedPlans = {
        data: DEFAULT_SCHEDULING_PLANS,
        expiresAt: now + CACHE_TTL_MS,
      }
      return DEFAULT_SCHEDULING_PLANS
    }

    cachedPlans = {
      data: parsed.data,
      expiresAt: now + CACHE_TTL_MS,
    }
    return parsed.data
  } catch (error) {
    console.error('[SchedulingPlans] Failed to load dynamic plans:', error)
    return DEFAULT_SCHEDULING_PLANS
  }
}

export async function saveSchedulingPlansConfig(
  plans: SchedulingPlansMap,
  updatedBy: string
): Promise<SchedulingPlansMap> {
  const validated = schedulingPlansConfigSchema.parse(plans)

  await db
    .collection(SETTINGS_COLLECTION)
    .doc(SCHEDULING_PLANS_DOC)
    .set(
      {
        plans: validated,
        updatedAt: Date.now(),
        updatedBy,
      },
      { merge: true }
    )

  invalidateSchedulingPlansCache()
  return validated
}
