'use server'

import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth/next'
import { verifyAdmin } from '@/app/server/verify-admin.server'
import {
  type BusinessPlansMap,
  businessPlansConfigSchema,
  getDefaultBusinessPlansMap,
} from '@/configs/plans-business-schema'
import { authOptions } from '@/lib/auth'
import {
  getBusinessPlansConfig,
  saveBusinessPlansConfig,
} from '@/lib/business/plans-store'

export async function getAdminBusinessPlansAction(): Promise<
  { success: true; plans: BusinessPlansMap } | { success: false; error: string }
> {
  const isAdmin = await verifyAdmin()
  if (!isAdmin) {
    return { success: false, error: 'Acesso negado' }
  }

  const plans = await getBusinessPlansConfig()
  return { success: true, plans }
}

export async function updateAdminBusinessPlansAction(
  input: BusinessPlansMap
): Promise<
  { success: true; plans: BusinessPlansMap } | { success: false; error: string }
> {
  const [isAdmin, session] = await Promise.all([
    verifyAdmin(),
    getServerSession(authOptions),
  ])

  if (!isAdmin || !session?.user?.id) {
    return { success: false, error: 'Acesso negado' }
  }

  const parsed = businessPlansConfigSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Configuração de planos inválida',
    }
  }

  try {
    const saved = await saveBusinessPlansConfig(
      parsed.data,
      session.user.email || session.user.id
    )
    revalidatePath('/')
    revalidatePath('/dashboard/assinatura')
    revalidatePath('/dashboard/business/planos-admin')
    return { success: true, plans: saved }
  } catch (error) {
    console.error('[BusinessAdminPlans] Failed to save plans:', error)
    return { success: false, error: 'Erro ao salvar planos empresariais' }
  }
}

export async function resetAdminBusinessPlansAction(): Promise<
  { success: true; plans: BusinessPlansMap } | { success: false; error: string }
> {
  return updateAdminBusinessPlansAction(getDefaultBusinessPlansMap())
}
