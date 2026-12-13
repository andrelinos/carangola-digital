'use server'

import { Timestamp } from 'firebase-admin/firestore'
import { authorizePropertyUpdate } from '@/actions/_helpers/property.helper'

interface Props {
  propertyId: string
  propertyDocPath?: string
  actionDescription?: string
  actionContactPhone?: string
  actionContactWhatsApp?: string
  actionContactSocial?: string
  actionContactEmail?: string
}

export async function propertyUpdateActionCard({
  propertyId,
  actionDescription = '',
  actionContactPhone = '',
  actionContactWhatsApp = '',
  actionContactSocial = '',
  actionContactEmail = '',
}: Props) {
  if (!propertyId) {
    throw new Error('Não autorizado')
  }

  const hasContent = Boolean(
    actionDescription?.trim() ||
      actionContactPhone?.trim() ||
      actionContactWhatsApp?.trim() ||
      actionContactSocial?.trim() ||
      actionContactEmail?.trim()
  )

  if (!hasContent) {
    throw new Error('Parâmetros ausentes')
  }

  const { propertyRef, error } = await authorizePropertyUpdate(propertyId)
  if (error || !propertyRef) {
    throw new Error(error?.error || 'Não autorizado')
  }

  try {
    await propertyRef.update({
      actionDescription,
      actionContactPhone,
      actionContactWhatsApp,
      actionContactSocial,
      actionContactEmail,
      updatedAt: Timestamp.now().toMillis(),
    })

    return { success: true }
  } catch {
    return null
  }
}
