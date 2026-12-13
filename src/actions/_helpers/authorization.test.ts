import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockGetServerSession = vi.fn()
const mockVerifyAdmin = vi.fn()
const mockDocGet = vi.fn()
const mockCollectionGroupGet = vi.fn()

vi.mock('server-only', () => ({}))

vi.mock('next-auth/next', () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}))

vi.mock('@/lib/auth', () => ({
  authOptions: {},
}))

vi.mock('@/app/server/verify-admin.server', () => ({
  verifyAdmin: (...args: unknown[]) => mockVerifyAdmin(...args),
}))

vi.mock('@/lib/firebase', () => ({
  db: {
    collection: vi.fn((colName: string) => ({
      doc: vi.fn((docId: string) => ({
        get: () => mockDocGet(colName, docId),
        collection: vi.fn((subCol: string) => ({
          doc: vi.fn((subId: string) => ({
            id: subId,
            get: () => mockDocGet(`${colName}/${docId}/${subCol}`, subId),
          })),
        })),
      })),
    })),
    collectionGroup: vi.fn(() => ({
      where: vi.fn(() => ({
        limit: vi.fn(() => ({
          get: () => mockCollectionGroupGet(),
        })),
      })),
    })),
  },
}))

import { authorizeProfileUpdate } from './business.helper'
import { authorizePropertyUpdate } from './property.helper'

describe('Authorization helpers (owner, delegated admin, general admin)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockVerifyAdmin.mockResolvedValue(false)
  })

  describe('authorizeProfileUpdate', () => {
    it('blocks unauthenticated users', async () => {
      mockGetServerSession.mockResolvedValue(null)
      const result = await authorizeProfileUpdate('profile-1')
      expect(result.error?.error).toBe('Não autorizado')
    })

    it('blocks authenticated users who are neither owner nor admin', async () => {
      mockGetServerSession.mockResolvedValue({
        user: { id: 'intruder', email: 'intruder@example.com' },
      })
      mockDocGet.mockResolvedValue({
        exists: true,
        data: () => ({ userId: 'owner-1', admins: [] }),
      })

      const result = await authorizeProfileUpdate('profile-1')
      expect(result.error?.error).toBe('Não autorizado')
    })

    it('allows the profile owner', async () => {
      mockGetServerSession.mockResolvedValue({
        user: { id: 'owner-1', email: 'owner@example.com' },
      })
      mockDocGet.mockResolvedValue({
        exists: true,
        data: () => ({ userId: 'owner-1', admins: [] }),
      })

      const result = await authorizeProfileUpdate('profile-1')
      expect(result.error).toBeUndefined()
      expect(result.profileRef).toBeDefined()
    })

    it('allows a delegated profile admin', async () => {
      mockGetServerSession.mockResolvedValue({
        user: { id: 'profile-admin-1', email: 'helper@example.com' },
      })
      mockDocGet.mockResolvedValue({
        exists: true,
        data: () => ({
          userId: 'owner-1',
          admins: [{ userId: 'profile-admin-1', email: 'helper@example.com' }],
        }),
      })

      const result = await authorizeProfileUpdate('profile-1')
      expect(result.error).toBeUndefined()
      expect(result.profileRef).toBeDefined()
    })

    it('allows the general platform administrator', async () => {
      mockGetServerSession.mockResolvedValue({
        user: { id: 'super-admin', email: 'admin@carangoladigital.com.br' },
      })
      mockVerifyAdmin.mockResolvedValue(true)
      mockDocGet.mockResolvedValue({
        exists: true,
        data: () => ({ userId: 'owner-1', admins: [] }),
      })

      const result = await authorizeProfileUpdate('profile-1')
      expect(result.error).toBeUndefined()
      expect(result.profileRef).toBeDefined()
    })
  })

  describe('authorizePropertyUpdate', () => {
    it('blocks unauthenticated users', async () => {
      mockGetServerSession.mockResolvedValue(null)
      const result = await authorizePropertyUpdate('prop-1')
      expect(result.error?.error).toBe('Não autorizado')
    })

    it('blocks authenticated users who are not owner or admin', async () => {
      mockGetServerSession.mockResolvedValue({
        user: { id: 'intruder', email: 'intruder@example.com' },
      })
      mockDocGet.mockResolvedValue({ exists: false })
      mockCollectionGroupGet.mockResolvedValue({
        empty: false,
        docs: [
          {
            ref: { parent: { parent: { id: 'owner-1' } } },
            data: () => ({ ownerId: 'owner-1', admins: [] }),
          },
        ],
      })

      const result = await authorizePropertyUpdate('prop-1')
      expect(result.error?.error).toBe('Não autorizado')
    })

    it('allows the property owner via fast path', async () => {
      mockGetServerSession.mockResolvedValue({
        user: { id: 'owner-1', email: 'owner@example.com' },
      })
      mockDocGet.mockResolvedValue({
        exists: true,
        data: () => ({ ownerId: 'owner-1' }),
      })

      const result = await authorizePropertyUpdate('prop-1')
      expect(result.error).toBeUndefined()
      expect(result.propertyRef).toBeDefined()
    })

    it('allows a delegated property admin', async () => {
      mockGetServerSession.mockResolvedValue({
        user: { id: 'prop-admin', email: 'helper@example.com' },
      })
      mockDocGet.mockResolvedValue({ exists: false })
      mockCollectionGroupGet.mockResolvedValue({
        empty: false,
        docs: [
          {
            ref: { parent: { parent: { id: 'owner-1' } } },
            data: () => ({
              ownerId: 'owner-1',
              admins: [{ userId: 'prop-admin' }],
            }),
          },
        ],
      })

      const result = await authorizePropertyUpdate('prop-1')
      expect(result.error).toBeUndefined()
      expect(result.propertyRef).toBeDefined()
    })

    it('allows the general platform administrator to edit any property', async () => {
      mockGetServerSession.mockResolvedValue({
        user: { id: 'super-admin', email: 'admin@carangoladigital.com.br' },
      })
      mockVerifyAdmin.mockResolvedValue(true)
      mockDocGet.mockResolvedValue({ exists: false })
      mockCollectionGroupGet.mockResolvedValue({
        empty: false,
        docs: [
          {
            ref: { parent: { parent: { id: 'owner-1' } } },
            data: () => ({ ownerId: 'owner-1', admins: [] }),
          },
        ],
      })

      const result = await authorizePropertyUpdate('prop-1')
      expect(result.error).toBeUndefined()
      expect(result.isSystemAdmin).toBe(true)
      expect(result.propertyRef).toBeDefined()
    })
  })
})
