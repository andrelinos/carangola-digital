'use server'

import { randomUUID } from 'node:crypto'
import { Timestamp } from 'firebase-admin/firestore'
import { authorizePropertyUpdate } from '@/actions/_helpers/property.helper'
import { db, storage } from '@/lib/firebase'
import { validateImageBuffer } from '@/utils/validate-image-file'

async function uploadNewImages(
  files: File[],
  userId: string,
  propertyId: string
): Promise<string[]> {
  if (!files || files.length === 0) {
    return []
  }

  const uploadPromises = files.map(async file => {
    if (file.size === 0) return null

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const validation = validateImageBuffer(buffer)

    if (!validation.valid) {
      throw new Error(validation.error)
    }

    const storageRef = storage.file(
      `properties-images/${userId}/${propertyId}/gallery/${randomUUID()}`
    )

    await storageRef.save(buffer, {
      contentType: validation.mimeType,
    })

    return storageRef.name
  })

  const results = await Promise.all(uploadPromises)
  return results.filter((path): path is string => path !== null)
}

async function deleteOldImages(paths: string[]) {
  if (!paths || paths.length === 0) {
    return
  }

  const deletePromises = paths.map(async path => {
    try {
      const storageRef = storage.file(path)
      await storageRef.delete()
    } catch (error) {
      console.warn(`Falha ao deletar imagem antiga: ${path}`, error)
    }
  })

  await Promise.all(deletePromises)
}

export async function updatePropertyGallery(formData: FormData) {
  let newImagePaths: string[] = []

  try {
    const propertyId = formData.get('propertyId') as string
    if (!propertyId) {
      throw new Error('ID da propriedade ausente.')
    }

    const { propertyRef, propertyData, userId, error } =
      await authorizePropertyUpdate(propertyId)
    if (error || !propertyRef || !userId) {
      throw new Error(error?.error || 'Não autorizado')
    }

    const ownerFolderId =
      typeof propertyData.ownerId === 'string' ? propertyData.ownerId : userId

    const newImages = formData.getAll('newImages') as File[]
    const imagesToDeleteJSON = formData.get('imagesToDelete') as string | null

    const imagesToDelete = imagesToDeleteJSON
      ? (JSON.parse(imagesToDeleteJSON) as string[])
      : []

    const [uploadedPaths] = await Promise.all([
      uploadNewImages(newImages, ownerFolderId, propertyId),
      deleteOldImages(imagesToDelete),
    ])
    newImagePaths = uploadedPaths

    await db.runTransaction(async transaction => {
      const docSnap = await transaction.get(propertyRef)
      if (!docSnap.exists) {
        throw new Error('Propriedade não encontrada.')
      }

      const currentImages: string[] = docSnap.data()?.images || []

      const updatedImages = currentImages.filter(
        path => !imagesToDelete.includes(path)
      )

      for (const newPath of newImagePaths) {
        if (!updatedImages.includes(newPath)) {
          updatedImages.push(newPath)
        }
      }

      transaction.update(propertyRef, {
        images: updatedImages,
        updatedAt: Timestamp.now().toMillis(),
      })
    })

    return { success: true }
  } catch (_error) {
    if (newImagePaths.length > 0) {
      await deleteOldImages(newImagePaths)
    }

    return false
  }
}
