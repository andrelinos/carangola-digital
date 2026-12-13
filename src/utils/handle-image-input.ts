import type { ChangeEvent } from 'react'

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/heic',
])

export function handleImageInput(e: ChangeEvent<HTMLInputElement>) {
  const file = e.target.files?.[0] ?? null

  if (!file || !ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return null
  }

  return URL.createObjectURL(file)
}
