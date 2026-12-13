import { describe, expect, it } from 'vitest'
import {
  detectImageMimeType,
  isValidCloudinaryImageUrl,
  validateImageBuffer,
} from './validate-image-file'

describe('validate-image-file', () => {
  it('detects valid JPEG, PNG, WebP, GIF, and AVIF headers', () => {
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ])
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ])
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ])
    const gif = new Uint8Array([
      0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00,
    ])
    const avif = new Uint8Array([
      0x00, 0x00, 0x00, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66,
    ])

    expect(detectImageMimeType(jpeg)).toBe('image/jpeg')
    expect(detectImageMimeType(png)).toBe('image/png')
    expect(detectImageMimeType(webp)).toBe('image/webp')
    expect(detectImageMimeType(gif)).toBe('image/gif')
    expect(detectImageMimeType(avif)).toBe('image/avif')
  })

  it('rejects disguised HTML, SVG, PDF, and plain text files', () => {
    const svg = new TextEncoder().encode('<svg><script>alert(1)</script></svg>')
    const html = new TextEncoder().encode('<!DOCTYPE html><html></html>')
    const pdf = new TextEncoder().encode('%PDF-1.7\n1 0 obj')
    const text = new TextEncoder().encode('hello world not an image')

    expect(validateImageBuffer(svg).valid).toBe(false)
    expect(validateImageBuffer(html).valid).toBe(false)
    expect(validateImageBuffer(pdf).valid).toBe(false)
    expect(validateImageBuffer(text).valid).toBe(false)
  })

  it('rejects empty buffers and oversized images', () => {
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ])

    expect(validateImageBuffer(new Uint8Array()).valid).toBe(false)
    expect(validateImageBuffer(png, { maxBytes: 8 }).valid).toBe(false)
    expect(validateImageBuffer(png, { maxBytes: 1024 }).valid).toBe(true)
  })

  it('validates Cloudinary image URLs strictly', () => {
    expect(
      isValidCloudinaryImageUrl(
        'https://res.cloudinary.com/demo/image/upload/v1234/sample.webp'
      )
    ).toBe(true)
    expect(
      isValidCloudinaryImageUrl('https://evil.com/image/upload/payload.html')
    ).toBe(false)
    expect(
      isValidCloudinaryImageUrl(
        'https://res.cloudinary.com/demo/raw/upload/script.js'
      )
    ).toBe(false)
    expect(isValidCloudinaryImageUrl('javascript:alert(1)')).toBe(false)
  })
})
