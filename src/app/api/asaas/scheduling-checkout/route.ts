import { type NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { z } from 'zod'
import type { AsaasSubscriptionCycle } from '@/_types/asaas'
import { authorizeProfileUpdate } from '@/actions/_helpers/business.helper'
import {
  asaasFetch,
  createAsaasCheckout,
  createOrFetchAsaasCustomer,
  updateAsaasCustomer,
} from '@/lib/asaas'
import { authOptions } from '@/lib/auth'
import { getSchedulingPlansConfig } from '@/lib/scheduling/plans-store'

const schedulingCheckoutSchema = z.object({
  profileId: z.string().min(1),
  planType: z.enum(['plus', 'pro']),
  userName: z.string().trim().min(2).max(120),
  cpfCnpj: z.string().trim().min(11).max(18),
  phone: z.string().trim().min(10).max(20),
  postalCode: z.string().trim().min(8).max(10),
  address: z.string().trim().min(2).max(120),
  addressNumber: z.string().trim().min(1).max(20),
  province: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
})

function toAsaasCycle(months: number): AsaasSubscriptionCycle {
  switch (months) {
    case 1:
      return 'MONTHLY'
    case 3:
      return 'QUARTERLY'
    case 6:
      return 'SEMIANNUALLY'
    default:
      return 'YEARLY'
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  }

  let rawBody: unknown
  try {
    rawBody = await req.json()
  } catch {
    return NextResponse.json({ error: 'Body inválido' }, { status: 400 })
  }

  const parsed = schedulingCheckoutSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Dados inválidos' },
      { status: 400 }
    )
  }

  const {
    profileId,
    planType,
    userName,
    cpfCnpj,
    phone,
    postalCode,
    address,
    addressNumber,
    province,
    city,
  } = parsed.data

  // Anti-IDOR: confirm caller owns or administers this business profile.
  const auth = await authorizeProfileUpdate(profileId)
  if (auth.error) {
    return NextResponse.json({ error: auth.error.error }, { status: 403 })
  }

  const plansMap = await getSchedulingPlansConfig()
  const planConfig = plansMap[planType]

  if (!planConfig || planConfig.priceCents <= 0) {
    return NextResponse.json({ error: 'Plano inválido' }, { status: 400 })
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.BASE_URL ||
    'http://localhost:3000'

  try {
    const customer = await createOrFetchAsaasCustomer({
      name: userName,
      email: session.user.email,
      externalReference: session.user.id,
      postalCode,
      address,
      addressNumber,
      province,
      city,
      cpfCnpj,
      phone,
    })

    await updateAsaasCustomer(customer.id, {
      postalCode,
      address,
      addressNumber,
      province,
      city,
      cpfCnpj,
      phone,
    })

    await asaasFetch(`/customers/${customer.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        postalCode,
        address,
        addressNumber,
        province,
        city,
        cpfCnpj,
        phone,
      }),
    })

    const today = new Date()
    const nextDueDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    const priceInReais = Number((planConfig.priceCents / 100).toFixed(2))
    const externalReference = `SCHEDULING:${profileId}:${planType}`

    const checkout = await createAsaasCheckout({
      billingTypes: ['CREDIT_CARD'],
      chargeTypes: ['RECURRENT'],
      minutesToExpire: 1440,
      externalReference,
      callback: {
        successUrl: `${siteUrl}/dashboard/agendamento?checkout=sucesso`,
        cancelUrl: `${siteUrl}/dashboard/agendamento?checkout=cancelado`,
        autoRedirect: true,
      },
      items: [
        {
          name: `Agendamento ${planConfig.title}`.substring(0, 30),
          description: planConfig.description,
          quantity: 1,
          value: priceInReais,
        },
      ],
      customer: customer.id,
      subscription: {
        cycle: toAsaasCycle(planConfig.durationMonths || 12),
        nextDueDate,
      },
    })

    const asaasBaseCheckoutUrl =
      process.env.NEXT_PUBLIC_ASAAS_ENV === 'production'
        ? 'https://asaas.com'
        : 'https://sandbox.asaas.com'

    return NextResponse.json({
      checkoutUrl: `${asaasBaseCheckoutUrl}/checkoutSession/show?id=${checkout.id}`,
      checkoutId: checkout.id,
    })
  } catch (error) {
    console.error('[Asaas Scheduling Checkout] Error:', error)
    return NextResponse.json(
      { error: 'Erro ao criar checkout Asaas' },
      { status: 500 }
    )
  }
}
