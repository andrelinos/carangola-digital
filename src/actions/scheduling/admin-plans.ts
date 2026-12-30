'use server'

import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth/next'
import type { SchedulingPlansMap } from '@/_types/scheduling'
import { verifyAdmin } from '@/app/server/verify-admin.server'
import {
  DEFAULT_SCHEDULING_PLANS,
  schedulingPlansConfigSchema,
} from '@/configs/plans-scheduling'
import { authOptions } from '@/lib/auth'
import {
  getSchedulingPlansConfig,
  saveSchedulingPlansConfig,
} from '@/lib/scheduling/plans-store'

export async function getAdminSchedulingPlansAction(): Promise<
  { success: true; plans: SchedulingPlansMap } | { success: false; error: string }
> {
  const isAdmin = await verifyAdmin()
  if (!isAdmin) {
    return { success: false, error: 'Acesso negado' }
  }

  const plans = await getSchedulingPlansConfig()
  return { success: true, plans }
}

export async function updateAdminSchedulingPlansAction(
  input: SchedulingPlansMap
): Promise<
  { success: true; plans: SchedulingPlansMap } | { success: false; error: string }
> {
  const [isAdmin, session] = await Promise.all([
    verifyAdmin(),
    getServerSession(authOptions),
  ])

  if (!isAdmin || !session?.user?.id) {
    return { success: false, error: 'Acesso negado' }
  }

  const parsed = schedulingPlansConfigSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Configuração de planos inválida',
    }
  }

  try {
    const saved = await saveSchedulingPlansConfig(
      parsed.data,
      session.user.email || session.user.id
    )
    revalidatePath('/dashboard/agendamento')
    revalidatePath('/dashboard/agendamento/planos-admin')
    return { success: true, plans: saved }
  } catch (error) {
    console.error('[SchedulingAdminPlans] Failed to save plans:', error)
    return { success: false, error: 'Erro ao salvar planos de agendamento' }
  }
}

export async function resetAdminSchedulingPlansAction(): Promise<
  { success: true; plans: SchedulingPlansMap } | { success: false; error: string }
> {
  return updateAdminSchedulingPlansAction(DEFAULT_SCHEDULING_PLANS)
}
