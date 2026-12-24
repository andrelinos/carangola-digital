import { Preference } from 'mercadopago'
import { type NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import type { PlanProps } from '@/_types/plan'
import { authorizeProfileUpdate } from '@/actions/_helpers/business.helper'
import {
  type PlanTypeProps,
  plansBusinessConfig,
} from '@/configs/plans-business'
import { authOptions } from '@/lib/auth'
import mpClient from '@/lib/mercado-pago'

interface RequestProps {
  profileId: string
  userEmail?: string | null
  plan: PlanProps
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  }

  let body: RequestProps
  try {
    body = (await req.json()) as RequestProps
  } catch {
    return NextResponse.json({ error: 'Body inválido' }, { status: 400 })
  }

  const { profileId, plan } = body
  const payerEmail = session.user.email || body.userEmail

  if (!profileId || !payerEmail || !plan?.id) {
    return NextResponse.json(
      { error: 'Parâmetros obrigatórios ausentes' },
      { status: 400 }
    )
  }

  // Verify the authenticated user owns or administers the target profile
  const { error: authError } = await authorizeProfileUpdate(profileId)
  if (authError) {
    return NextResponse.json({ error: authError.error }, { status: 403 })
  }

  // Never trust client-supplied price: resolve authoritative plan config on server
  const planKey = plan.id as PlanTypeProps
  const serverPlan = plansBusinessConfig[planKey]

  if (!serverPlan || planKey === 'free' || serverPlan.price <= 0) {
    return NextResponse.json({ error: 'Plano inválido' }, { status: 400 })
  }

  const unitPriceBrl = serverPlan.price / 100
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const userId = session.user.id

  try {
    const preference = new Preference(mpClient)

    const createdPreference = await preference.create({
      body: {
        external_reference: profileId,
        metadata: {
          profileId,
          userEmail: payerEmail,
          userId,
          plan: {
            type: planKey,
            name: serverPlan.title,
            period: plan.period || 'anual',
            price: unitPriceBrl,
          },
        },
        payer: {
          email: payerEmail,
        },
        items: [
          {
            id: planKey,
            title: serverPlan.title,
            quantity: 1,
            unit_price: unitPriceBrl,
            currency_id: 'BRL',
            category_id: 'digital_product',
          },
        ],
        payment_methods: {
          installments: 3,
        },
        auto_return: 'approved',
        back_urls: {
          success: `${siteUrl}/compra?status=sucesso`,
          failure: `${siteUrl}/compra?status=falha`,
          pending: `${siteUrl}/compra?status=pendente`,
        },
      },
    })

    if (!createdPreference.id) {
      throw new Error('No preferenceID')
    }

    return NextResponse.json({
      preferenceId: createdPreference.id,
      initPoint: createdPreference.init_point,
    })
  } catch {
    return NextResponse.json(
      { error: 'Erro ao criar checkout' },
      { status: 500 }
    )
  }
}
