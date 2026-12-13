'use server'

import { Timestamp } from 'firebase-admin/firestore'
import { authorizePropertyUpdate } from '@/actions/_helpers/property.helper'
import { generateKeywords } from '@/utils/generate-keywords'
import { normalizeText } from '@/utils/sanitize-text'

interface Props {
  title: string
  propertyId: string
}

export async function propertyUpdateTitle({ title, propertyId }: Props) {
  if (!propertyId || !title) {
    return false
  }

  const { propertyRef, error } = await authorizePropertyUpdate(propertyId)
  if (error || !propertyRef) {
    return false
  }

  try {
    const normalizedTitle = normalizeText(title)
    const keywords = generateKeywords(title)

    await propertyRef.update({
      title,
      nameLower: normalizedTitle,
      keywords,
      updatedAt: Timestamp.now().toMillis(),
    })

    return { success: true }
  } catch {
    return false
  }
}
