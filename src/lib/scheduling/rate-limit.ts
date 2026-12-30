import 'server-only'

import { LRUCache } from 'lru-cache'

interface RateLimitBucket {
  count: number
  resetAt: number
}

const bookingLimiter = new LRUCache<string, RateLimitBucket>({
  max: 2000,
  ttl: 15 * 60_000,
})

const WINDOW_MS = 15 * 60_000
const MAX_REQUESTS_PER_WINDOW = 8

export function checkBookingRateLimit(key: string): {
  allowed: boolean
  retryAfterSeconds: number
} {
  const now = Date.now()
  const existing = bookingLimiter.get(key)

  if (!existing || existing.resetAt <= now) {
    bookingLimiter.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return { allowed: true, retryAfterSeconds: 0 }
  }

  if (existing.count >= MAX_REQUESTS_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000),
    }
  }

  existing.count += 1
  bookingLimiter.set(key, existing)
  return { allowed: true, retryAfterSeconds: 0 }
}
