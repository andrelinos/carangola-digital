'use server'

import { Timestamp } from 'firebase-admin/firestore'
import { authorizePropertyUpdate } from '@/actions/_helpers/property.helper'

interface Props {
  status: string
  propertyId: string
}

export async function propertyUpdateStatus({ status, propertyId }: Props) {
  if (!propertyId || !status) {
    return false
  }

  const { propertyRef, error } = await authorizePropertyUpdate(propertyId)
  if (error || !propertyRef) {
    return false
  }

  try {
    await propertyRef.update({
      status,
      updatedAt: Timestamp.now().toMillis(),
    })

    return { success: true }
  } catch {
    return false
  }
}
