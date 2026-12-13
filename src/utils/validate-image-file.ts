export type AllowedImageMimeType =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'image/gif'
  | 'image/avif'
  | 'image/heic'

export const DEFAULT_MAX_IMAGE_BYTES = 10 * 1024 * 1024 // 10 MB

export type ImageValidationResult =
  | { valid: true; mimeType: AllowedImageMimeType; error?: undefined }
  | { valid: false; mimeType?: undefined; error: string }

function matchesBytes(
  bytes: Uint8Array,
  signature: readonly number[],
  offset = 0
): boolean {
  if (bytes.length < offset + signature.length) return false
  for (let i = 0; i < signature.length; i++) {
    if (bytes[offset + i] !== signature[i]) return false
  }
  return true
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  if (bytes.length < offset + length) return ''
  let out = ''
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(bytes[offset + i])
  }
  return out
}

/**
 * Inspects file magic bytes (header signature) to verify the real binary format.
 * Explicitly rejects SVG, HTML, scripts, PDFs, or renamed non-image files.
 */
export function detectImageMimeType(
  bytes: Uint8Array
): AllowedImageMimeType | null {
  if (bytes.length < 12) return null

  // JPEG: FF D8 FF
  if (matchesBytes(bytes, [0xff, 0xd8, 0xff])) {
    return 'image/jpeg'
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (matchesBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return 'image/png'
  }

  // WebP: RIFF....WEBP
  if (
    matchesBytes(bytes, [0x52, 0x49, 0x46, 0x46], 0) &&
    matchesBytes(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return 'image/webp'
  }

  // GIF: GIF87a or GIF89a
  if (
    matchesBytes(bytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) ||
    matchesBytes(bytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])
  ) {
    return 'image/gif'
  }

  // ISO BMFF (AVIF / HEIC): "ftyp" at offset 4
  if (readAscii(bytes, 4, 4) === 'ftyp') {
    const brand = readAscii(bytes, 8, 4)
    if (brand === 'avif' || brand === 'avis') return 'image/avif'
    if (brand === 'heic' || brand === 'heix' || brand === 'mif1') {
      return 'image/heic'
    }
  }

  return null
}

export function validateImageBuffer(
  bytes: Uint8Array,
  options: { maxBytes?: number } = {}
): ImageValidationResult {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_IMAGE_BYTES

  if (!bytes || bytes.length === 0) {
    return { valid: false, error: 'Arquivo de imagem vazio.' }
  }

  if (bytes.length > maxBytes) {
    const maxMB = Math.round(maxBytes / (1024 * 1024))
    return {
      valid: false,
      error: `A imagem excede o tamanho máximo permitido de ${maxMB}MB.`,
    }
  }

  const mimeType = detectImageMimeType(bytes)
  if (!mimeType) {
    return {
      valid: false,
      error:
        'Arquivo inválido. Envie apenas imagens reais (JPG, PNG, WebP, GIF ou AVIF).',
    }
  }

  return { valid: true, mimeType }
}

export async function validateImageFile(
  file: File,
  options: { maxBytes?: number } = {}
): Promise<ImageValidationResult> {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_IMAGE_BYTES

  if (!file || file.size === 0) {
    return { valid: false, error: 'Arquivo de imagem vazio.' }
  }

  if (file.size > maxBytes) {
    const maxMB = Math.round(maxBytes / (1024 * 1024))
    return {
      valid: false,
      error: `A imagem excede o tamanho máximo permitido de ${maxMB}MB.`,
    }
  }

  const headerSlice = file.slice(0, 16)
  const headerBuffer = await headerSlice.arrayBuffer()
  const mimeType = detectImageMimeType(new Uint8Array(headerBuffer))

  if (!mimeType) {
    return {
      valid: false,
      error:
        'Arquivo inválido. Envie apenas imagens reais (JPG, PNG, WebP, GIF ou AVIF).',
    }
  }

  return { valid: true, mimeType }
}

export function isValidCloudinaryImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'res.cloudinary.com' &&
      parsed.pathname.includes('/image/upload/')
    )
  } catch {
    return false
  }
}
