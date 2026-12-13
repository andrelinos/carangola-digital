'use server'

import { authorizePropertyUpdate } from '@/actions/_helpers/property.helper'
import { storage } from '@/lib/firebase'

interface DeleteProps {
  propertyId: string
}

export async function deleteProperty({ propertyId }: DeleteProps) {
  try {
    if (!propertyId) {
      return { success: false, error: 'ID da propriedade ausente' }
    }

    const { propertyRef, propertyData, error } =
      await authorizePropertyUpdate(propertyId)
    if (error || !propertyRef) {
      return { success: false, error: error?.error || 'Não autorizado' }
    }

    const imagesToDelete: { path: string; url: string }[] = propertyData?.images

    if (imagesToDelete && imagesToDelete.length > 0) {
      const deletePromises = imagesToDelete.map(image => {
        if (typeof image !== 'string' || !image) return null

        const file = storage.file(image)

        return file.delete().catch(err => {
          if (err.code === 404 || err.message.includes('No such object')) {
            console.warn(`Imagem não encontrada no storage: ${image}`)
          } else {
            console.error(`Falha ao excluir imagem: ${image}`)
          }
          return null
        })
      })

      await Promise.all(deletePromises)
    }

    await propertyRef.delete()

    return { success: true }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Falha ao excluir a propriedade.'

    return { success: false, error: errorMessage }
  }
}
