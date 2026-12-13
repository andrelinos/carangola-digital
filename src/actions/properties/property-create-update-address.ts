'use server'

import { Timestamp } from 'firebase-admin/firestore'
import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth/next'

import { authOptions } from '@/lib/auth'
import { db } from '@/lib/firebase'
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
  const session = await getServerSession(authOptions)
  const user = session?.user

  if (!user?.id) {
    throw new Error('Não autorizado')
  }
  const userId = user.id

  try {
    const propertyId = formData.get('propertyId') as string
    const addressJSON = formData.get('address') as string | null
    const slug = formData.get('slug') as string | null

    const parsedAddress = addressJSON ? JSON.parse(addressJSON) : null

    if (!propertyId || !parsedAddress) {
      throw new Error('Parâmetros ausentes')
    }

    const { title, ...addressFields } = parsedAddress

    const propertyRef = db
      .collection('properties')
      .doc(userId)
      .collection('user_properties')
      .doc(propertyId)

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
