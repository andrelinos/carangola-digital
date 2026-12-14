'use server'

import { Timestamp } from 'firebase-admin/firestore'
import { customAlphabet } from 'nanoid'
import { getServerSession } from 'next-auth/next'
import { getProfileData } from '@/app/server/get-profile-data'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/firebase'

const generateProtocolSuffix = customAlphabet(
  'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  6
)

export interface CreateClaimRequestResult {
  success: boolean
  protocolCode?: string
  businessName?: string
  error?: string
}

export async function createClaimRequest(
  slug: string
): Promise<CreateClaimRequestResult> {
  const session = await getServerSession(authOptions)
  const user = session?.user

  if (!user?.id) {
    return {
      success: false,
      error: 'Você precisa estar autenticado para reivindicar uma empresa.',
    }
  }

  const normalizedSlug = slug?.trim()
  if (!normalizedSlug) {
    return { success: false, error: 'Empresa inválida.' }
  }

  try {
    const profile = await getProfileData(normalizedSlug, user.id)

    if (!profile || !profile.id) {
      return { success: false, error: 'Empresa não encontrada.' }
    }

    if (profile.userId === user.id) {
      return {
        success: false,
        error: 'Você já é o proprietário desta empresa.',
      }
    }

    if (profile.hasOwner) {
      return {
        success: false,
        error: 'Esta empresa já possui um proprietário verificado.',
      }
    }

    // Reuse existing pending protocol for the same user & business to avoid duplicates
    const existingSnap = await db
      .collection('claim-requests')
      .where('profileId', '==', profile.id)
      .where('userId', '==', user.id)
      .where('status', '==', 'pending')
      .limit(1)
      .get()

    if (!existingSnap.empty) {
      const existingData = existingSnap.docs[0].data()
      return {
        success: true,
        protocolCode: existingData.protocolCode as string,
        businessName: profile.name,
      }
    }

    const protocolCode = `CD-${generateProtocolSuffix()}`
    const now = Timestamp.now().toMillis()

    await db.collection('claim-requests').add({
      protocolCode,
      profileId: profile.id,
      profileSlug: profile.slug,
      profileName: profile.name,
      userId: user.id,
      userName: user.name || null,
      userEmail: user.email || null,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    })

    return {
      success: true,
      protocolCode,
      businessName: profile.name,
    }
  } catch (error) {
    console.error('Error creating claim request:', error)
    return {
      success: false,
      error: 'Erro interno ao gerar protocolo. Tente novamente.',
    }
  }
}
