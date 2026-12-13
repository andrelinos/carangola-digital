'use server'

import { Timestamp } from 'firebase-admin/firestore'
import { revalidatePath } from 'next/cache'
import { authorizePropertyUpdate } from '@/actions/_helpers/property.helper'
import { generateKeywords } from '@/utils/generate-keywords'
import { normalizeText } from '@/utils/sanitize-text'

export interface PropertyAddressProps {
  address: string
  neighborhood: string
  cep: string
  latitude: number
  longitude: number
}

export async function createOrUpdatePropertyAddress(formData: FormData) {
  try {
    const propertyId = formData.get('propertyId') as string
    const addressJSON = formData.get('address') as string | null
    const slug = formData.get('slug') as string | null

    const parsedAddress = addressJSON ? JSON.parse(addressJSON) : null

    if (!propertyId || !parsedAddress) {
      return false
    }

    const { propertyRef, error } = await authorizePropertyUpdate(propertyId)
    if (error || !propertyRef) {
      return false
    }

    const { title, ...addressFields } = parsedAddress

    const updatePayload: Record<string, unknown> = {
      ...addressFields,
      updatedAt: Timestamp.now().toMillis(),
    }

    if (typeof title === 'string' && title.trim().length > 0) {
      updatePayload.title = title
      updatePayload.nameLower = normalizeText(title)
      updatePayload.keywords = generateKeywords(title)
    }

    await propertyRef.update(updatePayload)

    revalidatePath('/dashboard/imoveis')
    revalidatePath('/imoveis')
    if (slug) {
      revalidatePath(`/imoveis/${slug}`)
      revalidatePath(`/dashboard/imoveis/beacon/${slug}`)
    }

    return { success: true }
  } catch (_error) {
    return false
  }
}
