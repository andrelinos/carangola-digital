'use server'

import { randomUUID } from 'node:crypto'
import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import { revalidatePath } from 'next/cache'
import { invalidateBusinessSearchCache } from '@/lib/business-search-cache'
import { getDownloadURLFromPath, storage } from '@/lib/firebase'
import { generateKeywords } from '@/utils/generate-keywords'
import { validateImageBuffer } from '@/utils/validate-image-file'

import { authorizeProfileUpdate } from '../_helpers/business.helper'

async function handleImageUpload(
  file: File | null,
  currentPath: string | undefined,
  profileId: string,
  folder: 'cover-images' | 'logo-images'
) {
  if (!file || file.size === 0) {
    return null
  }

  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)
  const validation = validateImageBuffer(buffer)

  if (!validation.valid) {
    throw new Error(validation.error)
  }

  if (currentPath) {
    try {
      const oldStorageRef = storage.file(currentPath)
      await oldStorageRef.delete()
    } catch (error) {
      console.warn(`Falha ao deletar imagem antiga: ${currentPath}`, error)
    }
  }

  const storageRef = storage.file(
    `profiles-images/${profileId}/${folder}/${randomUUID()}`
  )
  await storageRef.save(buffer, {
    contentType: validation.mimeType,
  })

  return storageRef.name
}

export async function saveProfile(formData: FormData) {
  try {
    const profileId = formData.get('profileId') as string
    const { profileRef, error } = await authorizeProfileUpdate(profileId)
    if (error) {
      throw new Error(error.error)
    }

    const name = formData.get('name') as string
    const categoriesJSON = formData.get('categories') as string | null
    const categories = categoriesJSON ? JSON.parse(categoriesJSON) : []

    const coverPicValue = formData.get('coverPic') as File
    const logoPicValue = formData.get('logoPic') as File

    const coverPic = coverPicValue instanceof File ? coverPicValue : null
    const logoPic = logoPicValue instanceof File ? logoPicValue : null

    const currentProfileSnap = await profileRef.get()
    const currentData = currentProfileSnap.data()

    const [newCoverPath, newLogoPath] = await Promise.all([
      handleImageUpload(
        coverPic,
        currentData?.coverImagePath || currentData?.imagePath,
        profileId,
        'cover-images'
      ),
      handleImageUpload(
        logoPic,
        currentData?.logoImagePath,
        profileId,
        'logo-images'
      ),
    ])

    const normalizedName = name
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .trim()
    const categoryKeywords = Array.isArray(categories)
      ? categories.flatMap(cat =>
          typeof cat === 'string' ? generateKeywords(cat) : []
        )
      : []
    const keywords = [
      ...new Set([
        ...generateKeywords(normalizedName),
        ...categoryKeywords,
        profileId,
      ]),
    ]

    const updateData: Record<string, unknown> = {
      name,
      categories,
      keywords,
      nameLower: normalizedName,
      updatedAt: Timestamp.now().toMillis(),
      imagePath: FieldValue.delete(),
    }

    if (newCoverPath) {
      updateData.coverImagePath = newCoverPath
      const coverUrl = await getDownloadURLFromPath(newCoverPath)
      if (coverUrl) updateData.coverImageUrl = coverUrl
    }
    if (newLogoPath) {
      updateData.logoImagePath = newLogoPath
      const logoUrl = await getDownloadURLFromPath(newLogoPath)
      if (logoUrl) updateData.logoImageUrl = logoUrl
    }

    await profileRef.update(updateData)
    invalidateBusinessSearchCache()

    if (currentData?.slug) {
      revalidatePath(`/business/${currentData.slug}`)
      revalidatePath(`/business/${currentData.slug}`, 'layout')
    }

    return true
  } catch (_error) {
    return false
  }
}
