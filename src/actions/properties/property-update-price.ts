'use server'

import { Timestamp } from 'firebase-admin/firestore'
import { authorizePropertyUpdate } from '@/actions/_helpers/property.helper'

interface Props {
  price: number
  propertyId: string
}

export async function propertyUpdatePrice({ price, propertyId }: Props) {
  if (!propertyId || price === undefined || price === null) {
    return false
  }

  const { propertyRef, error } = await authorizePropertyUpdate(propertyId)
  if (error || !propertyRef) {
    return false
  }

  try {
    await propertyRef.update({
      price,
      updatedAt: Timestamp.now().toMillis(),
    })

    return true
  } catch {
    return false
  }
}
