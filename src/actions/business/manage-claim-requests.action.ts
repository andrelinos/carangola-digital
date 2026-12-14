'use server'

import { Timestamp } from 'firebase-admin/firestore'
import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth/next'
import { requireAdmin } from '@/app/server/verify-admin.server'
import { authOptions } from '@/lib/auth'
import { invalidateBusinessSearchCache } from '@/lib/business-search-cache'
import { db } from '@/lib/firebase'

export type ClaimRequestStatus = 'pending' | 'approved' | 'rejected'

export interface ClaimRequestItem {
  id: string
  protocolCode: string
  profileId: string
  profileSlug: string
  profileName: string
  userId: string
  userName: string | null
  userEmail: string | null
  status: ClaimRequestStatus
  rejectionReason: string | null
  createdAt: number
  updatedAt: number
  reviewedAt: number | null
  reviewedBy: string | null
}

export async function getAllClaimRequests(): Promise<ClaimRequestItem[]> {
  await requireAdmin()

  const snapshot = await db
    .collection('claim-requests')
    .orderBy('createdAt', 'desc')
    .limit(200)
    .get()

  return snapshot.docs.map(doc => {
    const data = doc.data()
    return {
      id: doc.id,
      protocolCode: String(data.protocolCode || ''),
      profileId: String(data.profileId || ''),
      profileSlug: String(data.profileSlug || ''),
      profileName: String(data.profileName || 'Sem nome'),
      userId: String(data.userId || ''),
      userName: typeof data.userName === 'string' ? data.userName : null,
      userEmail: typeof data.userEmail === 'string' ? data.userEmail : null,
      status: (data.status as ClaimRequestStatus) || 'pending',
      rejectionReason:
        typeof data.rejectionReason === 'string' ? data.rejectionReason : null,
      createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
      updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
      reviewedAt: typeof data.reviewedAt === 'number' ? data.reviewedAt : null,
      reviewedBy: typeof data.reviewedBy === 'string' ? data.reviewedBy : null,
    }
  })
}

export async function approveClaimRequest(
  claimId: string
): Promise<{ success: boolean; message: string }> {
  try {
    await requireAdmin()
  } catch {
    return {
      success: false,
      message:
        'Acesso negado. Apenas o administrador geral pode aprovar reivindicações.',
    }
  }

  if (!claimId?.trim()) {
    return { success: false, message: 'ID da reivindicação inválido.' }
  }

  const session = await getServerSession(authOptions)
  const reviewerEmail = session?.user?.email || 'admin'

  try {
    let profileSlug = ''

    await db.runTransaction(async transaction => {
      const claimRef = db.collection('claim-requests').doc(claimId)
      const claimSnap = await transaction.get(claimRef)

      if (!claimSnap.exists) {
        throw new Error('Solicitação de reivindicação não encontrada.')
      }

      const claimData = claimSnap.data()
      if (!claimData || claimData.status !== 'pending') {
        throw new Error('Esta solicitação já foi processada anteriormente.')
      }

      const profileId = claimData.profileId as string
      const claimantUserId = claimData.userId as string
      profileSlug = (claimData.profileSlug as string) || ''

      if (!profileId || !claimantUserId) {
        throw new Error('Dados incompletos na solicitação.')
      }

      const profileRef = db.collection('profiles').doc(profileId)
      const profileSnap = await transaction.get(profileRef)

      if (!profileSnap.exists) {
        throw new Error('Perfil da empresa não encontrado.')
      }

      const userRef = db.collection('users').doc(claimantUserId)
      const now = Timestamp.now().toMillis()

      transaction.update(profileRef, {
        userId: claimantUserId,
        hasOwner: true,
        updatedAt: now,
      })

      transaction.set(
        userRef,
        {
          hasProfileLink: true,
          myProfileLink: profileSlug || profileId,
          updatedAt: now,
        },
        { merge: true }
      )

      transaction.update(claimRef, {
        status: 'approved',
        reviewedAt: now,
        reviewedBy: reviewerEmail,
        updatedAt: now,
      })
    })

    invalidateBusinessSearchCache()
    revalidatePath('/dashboard/reivindicacoes')
    revalidatePath('/dashboard/todos-negocios')
    if (profileSlug) {
      revalidatePath(`/business/${profileSlug}`)
    }

    return {
      success: true,
      message: 'Reivindicação aprovada e empresa transferida com sucesso!',
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Falha ao aprovar reivindicação.'
    return { success: false, message }
  }
}

export async function rejectClaimRequest(
  claimId: string,
  reason?: string
): Promise<{ success: boolean; message: string }> {
  try {
    await requireAdmin()
  } catch {
    return {
      success: false,
      message:
        'Acesso negado. Apenas o administrador geral pode recusar reivindicações.',
    }
  }

  if (!claimId?.trim()) {
    return { success: false, message: 'ID da reivindicação inválido.' }
  }

  const session = await getServerSession(authOptions)
  const reviewerEmail = session?.user?.email || 'admin'

  try {
    const claimRef = db.collection('claim-requests').doc(claimId)
    const claimSnap = await claimRef.get()

    if (!claimSnap.exists) {
      return { success: false, message: 'Solicitação não encontrada.' }
    }

    if (claimSnap.data()?.status !== 'pending') {
      return {
        success: false,
        message: 'Esta solicitação já foi processada anteriormente.',
      }
    }

    const now = Timestamp.now().toMillis()
    await claimRef.update({
      status: 'rejected',
      rejectionReason: reason?.trim() || null,
      reviewedAt: now,
      reviewedBy: reviewerEmail,
      updatedAt: now,
    })

    revalidatePath('/dashboard/reivindicacoes')

    return { success: true, message: 'Reivindicação recusada.' }
  } catch {
    return { success: false, message: 'Falha ao recusar reivindicação.' }
  }
}
