import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

const TOKEN_BYTES = 32

export function generateManageToken(): { token: string; tokenHash: string } {
  const token = randomBytes(TOKEN_BYTES).toString('hex')
  return {
    token,
    tokenHash: hashManageToken(token),
  }
}

export function hashManageToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function verifyManageToken(token: string, expectedHash: string): boolean {
  if (!token || !expectedHash) return false

  const computedHash = hashManageToken(token)
  const computedBuf = Buffer.from(computedHash, 'utf8')
  const expectedBuf = Buffer.from(expectedHash, 'utf8')

  if (computedBuf.length !== expectedBuf.length) {
    timingSafeEqual(expectedBuf, expectedBuf)
    return false
  }

  return timingSafeEqual(computedBuf, expectedBuf)
}
