import { describe, expect, it } from 'vitest'
import {
  generateManageToken,
  hashManageToken,
  verifyManageToken,
} from './token'

describe('scheduling manage token security', () => {
  it('generates 256-bit hex tokens with matching SHA-256 hash', () => {
    const { token, tokenHash } = generateManageToken()
    expect(token).toHaveLength(64)
    expect(tokenHash).toHaveLength(64)
    expect(token).not.toBe(tokenHash)
    expect(hashManageToken(token)).toBe(tokenHash)
  })

  it('verifies valid tokens and rejects tampered or empty tokens', () => {
    const { token, tokenHash } = generateManageToken()
    expect(verifyManageToken(token, tokenHash)).toBe(true)
    expect(verifyManageToken(`${token.slice(0, -1)}0`, tokenHash)).toBe(
      token.endsWith('0')
    )
    expect(verifyManageToken('invalid', tokenHash)).toBe(false)
    expect(verifyManageToken('', tokenHash)).toBe(false)
  })
})
