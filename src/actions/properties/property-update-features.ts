'use server'

import { Timestamp } from 'firebase-admin/firestore'
import type { PropertyProps } from '@/_types/property'
import { authorizePropertyUpdate } from '@/actions/_helpers/property.helper'

interface Props {
  features: PropertyProps['features']
  propertyId: string
}

export async function propertyUpdateFeatures({ features, propertyId }: Props) {
  if (!propertyId || !features) {
    return false
  }

  const { propertyRef, error } = await authorizePropertyUpdate(propertyId)
  if (error || !propertyRef) {
    return false
  }

  try {
    await propertyRef.update({
      features,
      updatedAt: Timestamp.now().toMillis(),
    })

    return true
  } catch {
    return false
  }
}
