'use server'

import { Timestamp } from 'firebase-admin/firestore'
import { authorizePropertyUpdate } from '@/actions/_helpers/property.helper'

interface Props {
  description: string
  propertyId: string
}

export async function propertyUpdateDescription({
  description,
  propertyId,
}: Props) {
  if (!propertyId || !description) {
    return false
  }

  const { propertyRef, error } = await authorizePropertyUpdate(propertyId)
  if (error || !propertyRef) {
    return false
  }

  try {
    await propertyRef.update({
      description,
      updatedAt: Timestamp.now().toMillis(),
    })

    return { success: true }
  } catch {
    return false
  }
}
