import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mockGetServerSession = vi.fn()
const mockHandleAsaasWebhook = vi.fn()
const mockAuthorizeProfileUpdate = vi.fn()
const mockPreferenceCreate = vi.fn()

vi.mock('server-only', () => ({}))

vi.mock('next-auth/next', () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}))

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}))

vi.mock('@/lib/auth', () => ({
  authOptions: {},
}))

vi.mock('@/lib/firebase', () => ({
  db: {
    collection: vi.fn(),
    runTransaction: vi.fn(),
  },
}))

vi.mock('@/lib/business-search-cache', () => ({
  invalidateBusinessSearchCache: vi.fn(),
}))

vi.mock('@/app/server/asaas/handle-payment', () => ({
  handleAsaasWebhook: (...args: unknown[]) => mockHandleAsaasWebhook(...args),
}))

vi.mock('@/lib/asaas', () => ({
  asaasFetch: vi.fn(),
  createAsaasCheckout: vi.fn(),
  createOrFetchAsaasCustomer: vi.fn(),
  deleteAsaasSubscription: vi.fn(),
  updateAsaasCustomer: vi.fn(),
}))

vi.mock('@/actions/_helpers/business.helper', () => ({
  authorizeProfileUpdate: (...args: unknown[]) =>
    mockAuthorizeProfileUpdate(...args),
}))

vi.mock('@/lib/mercado-pago', () => ({
  default: {},
}))

vi.mock('mercadopago', () => ({
  Preference: class {
    create(...args: unknown[]) {
      return mockPreferenceCreate(...args)
    }
  },
}))

import {
  approveClaimRequest,
  rejectClaimRequest,
} from '@/actions/business/manage-claim-requests.action'
import { POST as cancelSubscriptionPost } from '@/app/api/asaas/cancel-subscription/route'
import { POST as asaasCheckoutPost } from '@/app/api/asaas/checkout/route'
import { POST as reactivateSubscriptionPost } from '@/app/api/asaas/reactivate-subscription/route'
import { POST as upgradePlanPost } from '@/app/api/asaas/upgrade-plan/route'
import { POST as asaasWebhookPost } from '@/app/api/asaas/webhook/route'
import { POST as mpCreateCheckoutPost } from '@/app/api/mercado-pago/create-checkout/route'
import { requireAdmin, verifyAdmin } from '@/app/server/verify-admin.server'
import { plansBusinessConfig } from '@/configs/plans-business'
import proxy from '@/proxy'

describe('Security audit: proxy, admin guards, and API routes', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    vi.clearAllMocks()
    process.env = { ...originalEnv }
  })

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  describe('proxy route protection & security headers', () => {
    it.each([
      '/dashboard',
      '/dashboard/reivindicacoes',
      '/dashboard/todos-negocios',
      '/reivindicar-empresa',
      '/criar',
    ])('redirects unauthenticated requests on %s to /acesso', path => {
      const req = new NextRequest(`https://carangoladigital.com.br${path}`)
      const res = proxy(req)

      expect(res.status).toBe(307)
      const location = res.headers.get('location')
      expect(location).toContain('/acesso')
      expect(location).toContain(`callbackUrl=${encodeURIComponent(path)}`)
    })

    it('allows authenticated requests to /dashboard with security headers', () => {
      const req = new NextRequest(
        'https://carangoladigital.com.br/dashboard/reivindicacoes',
        {
          headers: { cookie: 'next-auth.session-token=valid-token' },
        }
      )
      const res = proxy(req)

      expect(res.status).toBe(200)
      expect(res.headers.get('X-Frame-Options')).toBe('DENY')
      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')
      expect(res.headers.get('Content-Security-Policy')).toContain(
        "frame-ancestors 'none'"
      )
    })

    it('allows public routes without session cookie', () => {
      const req = new NextRequest('https://carangoladigital.com.br/business')
      const res = proxy(req)
      expect(res.status).toBe(200)
    })
  })

  describe('verifyAdmin / requireAdmin (general admin guard)', () => {
    it('fails closed when ADMIN_EMAILS and ADMIN_EMAIL are not configured', async () => {
      delete process.env.ADMIN_EMAILS
      delete process.env.ADMIN_EMAIL
      mockGetServerSession.mockResolvedValue({
        user: { id: 'u1', email: 'any@example.com' },
      })

      await expect(requireAdmin()).rejects.toThrow()
      expect(await verifyAdmin()).toBe(false)
    })

    it('rejects non-admin users and accepts configured CSV/JSON admin emails', async () => {
      process.env.ADMIN_EMAILS =
        '["admin1@carangoladigital.com.br","admin2@carangoladigital.com.br"]'

      mockGetServerSession.mockResolvedValue({
        user: { id: 'u1', email: 'user@example.com' },
      })
      expect(await verifyAdmin()).toBe(false)

      mockGetServerSession.mockResolvedValue({
        user: { id: 'u2', email: 'admin2@carangoladigital.com.br' },
      })
      expect(await verifyAdmin()).toBe(true)
    })
  })

  describe('Asaas API routes security', () => {
    it('rejects Asaas webhook calls with missing or invalid token (401)', async () => {
      process.env.ASAAS_WEBHOOK_TOKEN = 'super-secret-token'

      const reqMissing = new Request(
        'https://carangoladigital.com.br/api/asaas/webhook',
        {
          method: 'POST',
          body: JSON.stringify({ event: 'PAYMENT_CONFIRMED' }),
        }
      )
      expect((await asaasWebhookPost(reqMissing)).status).toBe(401)

      const reqInvalid = new Request(
        'https://carangoladigital.com.br/api/asaas/webhook',
        {
          method: 'POST',
          headers: { 'asaas-access-token': 'wrong-token' },
          body: JSON.stringify({ event: 'PAYMENT_CONFIRMED' }),
        }
      )
      expect((await asaasWebhookPost(reqInvalid)).status).toBe(401)
      expect(mockHandleAsaasWebhook).not.toHaveBeenCalled()
    })

    it('accepts Asaas webhook with matching token', async () => {
      process.env.ASAAS_WEBHOOK_TOKEN = 'super-secret-token'
      mockHandleAsaasWebhook.mockResolvedValue(undefined)

      const reqValid = new Request(
        'https://carangoladigital.com.br/api/asaas/webhook',
        {
          method: 'POST',
          headers: { 'asaas-access-token': 'super-secret-token' },
          body: JSON.stringify({ event: 'PAYMENT_CONFIRMED' }),
        }
      )
      const res = await asaasWebhookPost(reqValid)
      expect(res.status).toBe(200)
      expect(mockHandleAsaasWebhook).toHaveBeenCalledTimes(1)
    })

    it('blocks unauthenticated requests on Asaas checkout, cancel, upgrade, and reactivate', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const checkoutRes = await asaasCheckoutPost(
        new NextRequest('https://carangoladigital.com.br/api/asaas/checkout', {
          method: 'POST',
          body: JSON.stringify({}),
        })
      )
      expect(checkoutRes.status).toBe(401)

      const cancelRes = await cancelSubscriptionPost()
      expect(cancelRes.status).toBe(401)

      const upgradeRes = await upgradePlanPost(
        new NextRequest(
          'https://carangoladigital.com.br/api/asaas/upgrade-plan',
          {
            method: 'POST',
            body: JSON.stringify({ newPlanType: 'pro' }),
          }
        )
      )
      expect(upgradeRes.status).toBe(401)

      const reactivateRes = await reactivateSubscriptionPost()
      expect(reactivateRes.status).toBe(401)
    })

    it('blocks IDOR on Asaas checkout when body.userId differs from session user', async () => {
      mockGetServerSession.mockResolvedValue({
        user: { id: 'attacker-id', email: 'attacker@example.com' },
      })

      const res = await asaasCheckoutPost(
        new NextRequest('https://carangoladigital.com.br/api/asaas/checkout', {
          method: 'POST',
          body: JSON.stringify({
            planType: 'pro',
            userId: 'victim-id',
            userEmail: 'victim@example.com',
            postalCode: '36800-000',
            address: 'Rua A',
            addressNumber: '10',
            province: 'Centro',
            city: 'Carangola',
            cpfCnpj: '12345678901',
            phone: '32999999999',
          }),
        })
      )
      expect(res.status).toBe(403)
    })
  })

  describe('Mercado Pago create-checkout security', () => {
    it('returns 401 when unauthenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const res = await mpCreateCheckoutPost(
        new NextRequest(
          'https://carangoladigital.com.br/api/mercado-pago/create-checkout',
          {
            method: 'POST',
            body: JSON.stringify({ profileId: 'p1', plan: { id: 'pro' } }),
          }
        )
      )
      expect(res.status).toBe(401)
    })

    it('returns 403 when user does not own or administer profileId', async () => {
      mockGetServerSession.mockResolvedValue({
        user: { id: 'intruder', email: 'intruder@example.com' },
      })
      mockAuthorizeProfileUpdate.mockResolvedValue({
        error: { success: false, error: 'Não autorizado' },
      })

      const res = await mpCreateCheckoutPost(
        new NextRequest(
          'https://carangoladigital.com.br/api/mercado-pago/create-checkout',
          {
            method: 'POST',
            body: JSON.stringify({
              profileId: 'victim-profile',
              plan: { id: 'pro', price: 0.01 },
            }),
          }
        )
      )
      expect(res.status).toBe(403)
      expect(mockPreferenceCreate).not.toHaveBeenCalled()
    })

    it('ignores client-tampered price and uses authoritative server plan price', async () => {
      mockGetServerSession.mockResolvedValue({
        user: { id: 'owner-1', email: 'owner@example.com' },
      })
      mockAuthorizeProfileUpdate.mockResolvedValue({ profileRef: {} })
      mockPreferenceCreate.mockResolvedValue({
        id: 'pref-123',
        init_point: 'https://mercadopago.com/checkout/pref-123',
      })

      const res = await mpCreateCheckoutPost(
        new NextRequest(
          'https://carangoladigital.com.br/api/mercado-pago/create-checkout',
          {
            method: 'POST',
            body: JSON.stringify({
              profileId: 'profile-1',
              plan: { id: 'pro', name: 'Fake', price: 0.01, period: 'anual' },
            }),
          }
        )
      )

      expect(res.status).toBe(200)
      const expectedBrl = plansBusinessConfig.pro.price / 100
      expect(mockPreferenceCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          body: expect.objectContaining({
            items: [
              expect.objectContaining({
                id: 'pro',
                unit_price: expectedBrl,
              }),
            ],
          }),
        })
      )
    })
  })

  describe('Admin-only claim actions', () => {
    it('blocks non-admin callers from approving or rejecting claim requests', async () => {
      process.env.ADMIN_EMAILS = 'admin@carangoladigital.com.br'
      mockGetServerSession.mockResolvedValue({
        user: { id: 'normal-user', email: 'normal@example.com' },
      })

      const approveRes = await approveClaimRequest('claim-1')
      expect(approveRes.success).toBe(false)
      expect(approveRes.message).toContain('Acesso negado')

      const rejectRes = await rejectClaimRequest('claim-1', 'spam')
      expect(rejectRes.success).toBe(false)
      expect(rejectRes.message).toContain('Acesso negado')
    })
  })
})
