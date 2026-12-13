'use server'

import { Timestamp } from 'firebase-admin/firestore'
import type { PropertyProps } from '@/_types/property'
import { authorizePropertyUpdate } from '@/actions/_helpers/property.helper'

interface Props {
  characteristics: PropertyProps['characteristics']
  propertyId: string
}

export async function propertyUpdateCharacteristics({
  characteristics,
  propertyId,
}: Props) {
  if (!propertyId || !characteristics) {
    return false
  }

  const { propertyRef, error } = await authorizePropertyUpdate(propertyId)
  if (error || !propertyRef) {
    return false
  }

  try {
    await propertyRef.update({
      characteristics,
      updatedAt: Timestamp.now().toMillis(),
    })

    return { success: true }
  } catch {
    return false
  }
}
