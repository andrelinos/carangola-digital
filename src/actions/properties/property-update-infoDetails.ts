'use server'

import { Timestamp } from 'firebase-admin/firestore'
import { authorizePropertyUpdate } from '@/actions/_helpers/property.helper'

interface Props {
  infoDetails: Record<string, string>
  propertyId: string
}

export async function propertyUpdateInfoDetails({
  infoDetails,
  propertyId,
}: Props) {
  if (!propertyId || !infoDetails) {
    return false
  }

  const { propertyRef, error } = await authorizePropertyUpdate(propertyId)
  if (error || !propertyRef) {
    return false
  }

  try {
    await propertyRef.update({
      ...infoDetails,
      updatedAt: Timestamp.now().toMillis(),
    })

    return { success: true }
  } catch {
    return false
  }
}
