'use server'

import { Timestamp } from 'firebase-admin/firestore'
import { invalidateBusinessSearchCache } from '@/lib/business-search-cache'
import { authorizeProfileUpdate } from '../_helpers/business.helper'

export async function updateBusinessDescription(formData: FormData) {
  try {
    const profileId = formData.get('profileId') as string

    const { profileRef, error } = await authorizeProfileUpdate(profileId)
    if (error) return error

    const businessDescription = formData.get('businessDescription') as string

    await profileRef.update({
      businessDescription,
      updatedAt: Timestamp.now().toMillis(),
    })

    invalidateBusinessSearchCache()
    return { success: true }
  } catch (_error) {
    return { success: false, error: 'Erro interno do servidor' }
  }
}
