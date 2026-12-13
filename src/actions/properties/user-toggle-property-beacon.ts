'use server'

import { Timestamp } from 'firebase-admin/firestore'
import { revalidatePath } from 'next/cache'
import { authorizePropertyUpdate } from '@/actions/_helpers/property.helper'
import {
  type PlanTypeProps,
  plansBusinessConfig,
} from '@/configs/plans-business'
import { db } from '@/lib/firebase'

export async function userTogglePropertyBeacon({
  propertyId,
  isBeaconActive,
}: {
  propertyId: string
  isBeaconActive: boolean
}) {
  if (!propertyId) {
    return { success: false, message: 'ID do imóvel não fornecido.' }
  }

  const { propertyRef, userId, isSystemAdmin, error } =
    await authorizePropertyUpdate(propertyId)
  if (error || !propertyRef || !userId) {
    return { success: false, message: error?.error || 'Não autorizado' }
  }

  try {
    if (isBeaconActive && !isSystemAdmin) {
      const userDoc = await db.collection('users').doc(userId).get()
      const userData = userDoc.data()

      const planActive =
        userData?.planActive?.profiles ?? userData?.planActive ?? null

      const planType = (planActive?.type || 'free') as PlanTypeProps
      const planConfig =
        plansBusinessConfig[planType] ?? plansBusinessConfig.free
      const limit = Number(planConfig.mapHighlights?.limit) ?? 0

      if (limit === 0) {
        return {
          success: false,
          message:
            'Seu plano atual não permite destacar no mapa. Faça upgrade.',
        }
      }

      if (limit !== -1) {
        const beaconSnapshot = await db
          .collection('properties')
          .doc(userId)
          .collection('user_properties')
          .where('isBeaconActive', '==', true)
          .get()

        if (beaconSnapshot.size >= limit) {
          return {
            success: false,
            message: `Limite atingido. Seu plano permite destacar até ${limit} endereço(s) no mapa simultaneamente.`,
          }
        }
      }
    }

    await propertyRef.update({
      isBeaconActive,
      updatedAt: Timestamp.now().toMillis(),
    })

    revalidatePath('/dashboard/imoveis')
    revalidatePath('/dashboard/todos-imoveis')
    revalidatePath('/')

    return {
      success: true,
      message: isBeaconActive
        ? 'Endereço visível no mapa!'
        : 'Endereço removido do mapa.',
    }
  } catch (error) {
    console.error('Erro ao alternar beacon do imóvel:', error)
    return { success: false, message: 'Erro interno do servidor.' }
  }
}
