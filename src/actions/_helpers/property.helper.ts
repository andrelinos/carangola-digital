import 'server-only'

import type { DocumentData, DocumentReference } from 'firebase-admin/firestore'
import { getServerSession } from 'next-auth/next'
import { verifyAdmin } from '@/app/server/verify-admin.server'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/firebase'

interface PropertyAdminUser {
  userId: string
  email?: string
  name?: string
}

type AuthError = { success: false; error: string }

export type AuthorizePropertyResult =
  | {
      propertyRef: DocumentReference
      propertyData: DocumentData
      userId: string
      isSystemAdmin: boolean
      error?: undefined
    }
  | {
      propertyRef?: undefined
      propertyData?: undefined
      userId?: undefined
      isSystemAdmin?: undefined
      error: AuthError
    }

/**
 * Authorizes a property mutation for:
 * - Property owner (`ownerId === session.user.id`)
 * - Property-level admin (`admins` array contains `session.user.id`)
 * - General platform administrator (`verifyAdmin()`)
 */
export async function authorizePropertyUpdate(
  propertyId: string
): Promise<AuthorizePropertyResult> {
  const session = await getServerSession(authOptions)
  const user = session?.user

  if (!user?.id) {
    return { error: { success: false, error: 'Não autorizado' } }
  }

  if (!propertyId?.trim()) {
    return { error: { success: false, error: 'ID do imóvel é obrigatório' } }
  }

  const currentUserId = user.id

  // Fast path: check under current user's own subcollection first
  const ownRef = db
    .collection('properties')
    .doc(currentUserId)
    .collection('user_properties')
    .doc(propertyId)
  const ownDoc = await ownRef.get()

  if (ownDoc.exists) {
    const isSystemAdmin = await verifyAdmin()
    return {
      propertyRef: ownRef,
      propertyData: ownDoc.data() || {},
      userId: currentUserId,
      isSystemAdmin,
    }
  }

  // Fallback for general admin or delegated property admin: locate via collectionGroup
  const groupSnap = await db
    .collectionGroup('user_properties')
    .where('id', '==', propertyId)
    .limit(1)
    .get()

  if (groupSnap.empty) {
    return { error: { success: false, error: 'Imóvel não encontrado' } }
  }

  const targetDoc = groupSnap.docs[0]
  const data = targetDoc.data() || {}
  const ownerId =
    typeof data.ownerId === 'string'
      ? data.ownerId
      : targetDoc.ref.parent.parent?.id

  const isOwner = ownerId === currentUserId
  const admins = Array.isArray(data.admins)
    ? (data.admins as PropertyAdminUser[])
    : []
  const isPropertyAdmin = admins.some(admin => admin.userId === currentUserId)
  const isSystemAdmin = await verifyAdmin()

  if (!isOwner && !isPropertyAdmin && !isSystemAdmin) {
    console.warn(
      `ACCESS DENIED: User ${currentUserId} attempted to modify property ${propertyId}`
    )
    return { error: { success: false, error: 'Não autorizado' } }
  }

  return {
    propertyRef: targetDoc.ref,
    propertyData: data,
    userId: currentUserId,
    isSystemAdmin,
  }
}
