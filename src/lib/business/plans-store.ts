import 'server-only'

import {
  type BusinessPlansMap,
  businessPlansConfigSchema,
  getDefaultBusinessPlansMap,
} from '@/configs/plans-business-schema'
import { db } from '@/lib/firebase'

const SETTINGS_COLLECTION = 'platform_settings'
const BUSINESS_PLANS_DOC = 'business_plans'
const CACHE_TTL_MS = 60_000

let cachedBusinessPlans: { data: BusinessPlansMap; expiresAt: number } | null =
  null

export function invalidateBusinessPlansCache() {
  cachedBusinessPlans = null
}

// Loads admin-configured business plans from Firestore with safe fallback to defaults.
export async function getBusinessPlansConfig(): Promise<BusinessPlansMap> {
  const now = Date.now()
  if (cachedBusinessPlans && cachedBusinessPlans.expiresAt > now) {
    return cachedBusinessPlans.data
  }

  const defaults = getDefaultBusinessPlansMap()

  try {
    const snap = await db
      .collection(SETTINGS_COLLECTION)
      .doc(BUSINESS_PLANS_DOC)
      .get()

    if (!snap.exists) {
      cachedBusinessPlans = { data: defaults, expiresAt: now + CACHE_TTL_MS }
      return defaults
    }

    const raw = snap.data() as { plans?: unknown } | undefined
    const parsed = businessPlansConfigSchema.safeParse(raw?.plans)

    if (!parsed.success) {
      cachedBusinessPlans = { data: defaults, expiresAt: now + CACHE_TTL_MS }
      return defaults
    }

    cachedBusinessPlans = {
      data: parsed.data,
      expiresAt: now + CACHE_TTL_MS,
    }
    return parsed.data
  } catch (error) {
    console.error('[BusinessPlans] Failed to load dynamic plans:', error)
    return defaults
  }
}

export async function saveBusinessPlansConfig(
  plans: BusinessPlansMap,
  updatedBy: string
): Promise<BusinessPlansMap> {
  const validated = businessPlansConfigSchema.parse(plans)

  await db
    .collection(SETTINGS_COLLECTION)
    .doc(BUSINESS_PLANS_DOC)
    .set(
      {
        plans: validated,
        updatedAt: Date.now(),
        updatedBy,
      },
      { merge: true }
    )

  invalidateBusinessPlansCache()
  return validated
}
