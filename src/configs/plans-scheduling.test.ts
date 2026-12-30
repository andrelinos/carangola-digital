import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SCHEDULING_PLANS,
  isWithinPlanLimit,
  resolveActiveSchedulingPlanKey,
  schedulingPlansConfigSchema,
} from './plans-scheduling'

describe('plans-scheduling config', () => {
  it('validates default 3 plans with expected prices and limits', () => {
    const parsed = schedulingPlansConfigSchema.safeParse(
      DEFAULT_SCHEDULING_PLANS
    )
    expect(parsed.success).toBe(true)

    expect(DEFAULT_SCHEDULING_PLANS.free.priceCents).toBe(0)
    expect(DEFAULT_SCHEDULING_PLANS.plus.priceCents).toBe(2990)
    expect(DEFAULT_SCHEDULING_PLANS.pro.priceCents).toBe(4990)

    expect(DEFAULT_SCHEDULING_PLANS.free.limits.maxProfessionals).toBe(1)
    expect(DEFAULT_SCHEDULING_PLANS.plus.limits.maxProfessionals).toBe(3)
    expect(DEFAULT_SCHEDULING_PLANS.pro.limits.maxProfessionals).toBe(-1)
  })

  it('rejects free plan with non-zero price', () => {
    const invalid = {
      ...DEFAULT_SCHEDULING_PLANS,
      free: { ...DEFAULT_SCHEDULING_PLANS.free, priceCents: 100 },
    }
    expect(schedulingPlansConfigSchema.safeParse(invalid).success).toBe(false)
  })

  it('resolves active plan and downgrades expired or inactive subscriptions to free', () => {
    const now = 1_700_000_000_000
    expect(resolveActiveSchedulingPlanKey(undefined, now)).toBe('free')
    expect(
      resolveActiveSchedulingPlanKey(
        {
          planType: 'plus',
          status: 'active',
          expiresAt: now + 10_000,
          updatedAt: now,
        },
        now
      )
    ).toBe('plus')
    expect(
      resolveActiveSchedulingPlanKey(
        {
          planType: 'pro',
          status: 'active',
          expiresAt: now - 1,
          updatedAt: now,
        },
        now
      )
    ).toBe('free')
    expect(
      resolveActiveSchedulingPlanKey(
        {
          planType: 'pro',
          status: 'canceled',
          expiresAt: now + 10_000,
          updatedAt: now,
        },
        now
      )
    ).toBe('free')
  })

  it('handles unlimited (-1) and bounded limits correctly', () => {
    expect(isWithinPlanLimit(500, -1)).toBe(true)
    expect(isWithinPlanLimit(2, 3)).toBe(true)
    expect(isWithinPlanLimit(3, 3)).toBe(false)
  })
})
