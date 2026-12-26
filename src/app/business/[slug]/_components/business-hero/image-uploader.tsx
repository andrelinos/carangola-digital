'use client'

import clsx from 'clsx'
import { Camera, Check, Crop as CropIcon, Loader2 } from 'lucide-react'
import Image from 'next/image'
import { type ChangeEvent, useEffect, useRef, useState } from 'react'
import {
  type Crop,
  centerCrop,
  makeAspectCrop,
  type PixelCrop,
  ReactCrop,
} from 'react-image-crop'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { compressImage } from '@/utils/compress-image'
import { validateImageFile } from '@/utils/validate-image-file'

interface ImageUploaderProps {
  label: string
  aspectRatio: number
  initialImageUrl?: string
  onCropComplete: (file: File | null) => void
  className?: string
  container?: string
  recommendation?: string
}

async function getCroppedImg(
  image: HTMLImageElement,
  crop: PixelCrop,
  fileName: string
): Promise<File | null> {
  const canvas = document.createElement('canvas')
  const scaleX = image.naturalWidth / image.width
  const scaleY = image.naturalHeight / image.height

  canvas.width = Math.max(1, Math.floor(crop.width * scaleX))
  canvas.height = Math.max(1, Math.floor(crop.height * scaleY))

  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.drawImage(
    image,
    crop.x * scaleX,
    crop.y * scaleY,
    crop.width * scaleX,
    crop.height * scaleY,
    0,
    0,
    canvas.width,
    canvas.height
  )

  const blob = await new Promise<Blob | null>(resolve => {
    canvas.toBlob(resolve, 'image/jpeg', 0.95)
  })

  if (!blob) return null

  const uncompressedFile = new File([blob], fileName, { type: 'image/jpeg' })
  return compressImage(uncompressedFile)
}

export function ImageUploader({
  label,
  aspectRatio,
  initialImageUrl,
  onCropComplete,
  recommendation,
  className,
  container,
}: ImageUploaderProps) {
  const [imgSrc, setImgSrc] = useState('')
  const [croppedPreviewUrl, setCroppedPreviewUrl] = useState<string | null>(
    null
  )
  const [isCropModalOpen, setIsCropModalOpen] = useState(false)
  const [isApplyingCrop, setIsApplyingCrop] = useState(false)
  const [crop, setCrop] = useState<Crop>()
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>()

  const imgRef = useRef<HTMLImageElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    return () => {
      if (croppedPreviewUrl) {
        URL.revokeObjectURL(croppedPreviewUrl)
      }
    }
  }, [croppedPreviewUrl])

  async function onSelectFile(e: ChangeEvent<HTMLInputElement>) {
    const selectedFile = e.target.files?.[0]
    e.target.value = ''
    if (!selectedFile) return

    const validation = await validateImageFile(selectedFile)
    if (!validation.valid) {
      toast.error(validation.error)
      return
    }

    setCrop(undefined)
    setCompletedCrop(undefined)
    const reader = new FileReader()
    reader.addEventListener('load', () => {
      setImgSrc(reader.result?.toString() || '')
      setIsCropModalOpen(true)
    })
    reader.readAsDataURL(selectedFile)
  }

  function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const { width, height } = e.currentTarget
    const initialCrop = centerCrop(
      makeAspectCrop({ unit: '%', width: 90 }, aspectRatio, width, height),
      width,
      height
    )
    setCrop(initialCrop)
    setCompletedCrop({
      unit: 'px',
      x: (initialCrop.x / 100) * width,
      y: (initialCrop.y / 100) * height,
      width: (initialCrop.width / 100) * width,
      height: (initialCrop.height / 100) * height,
    })
  }

  async function handleApplyCrop() {
    if (!completedCrop?.width || !completedCrop?.height || !imgRef.current) {
      toast.error('Selecione uma área válida para recortar.')
      return
    }

    setIsApplyingCrop(true)
    try {
      const croppedFile = await getCroppedImg(
        imgRef.current,
        completedCrop,
        'cropped-image.jpeg'
      )

      if (!croppedFile) {
        toast.error('Não foi possível processar a imagem.')
        return
      }

      if (croppedPreviewUrl) {
        URL.revokeObjectURL(croppedPreviewUrl)
      }

      const nextPreviewUrl = URL.createObjectURL(croppedFile)
      setCroppedPreviewUrl(nextPreviewUrl)
      onCropComplete(croppedFile)
      setIsCropModalOpen(false)
    } catch {
      toast.error('Erro ao recortar a imagem.')
    } finally {
      setIsApplyingCrop(false)
    }
  }

  const displayImageUrl = croppedPreviewUrl || initialImageUrl

  return (
    <div className={clsx('flex flex-col gap-2.5', container)}>
      <span className="text-card-foreground text-sm font-semibold">
        {label}
      </span>

      {/* Bounded Preview Card */}
      <div
        className={clsx(
          'group border-border bg-secondary/40 hover:border-primary/50 relative flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed transition-colors',
          className
        )}
      >
        {displayImageUrl ? (
          <>
            {croppedPreviewUrl ? (
              // biome-ignore lint/performance/noImgElement: blob URL preview from cropped file
              <img
                src={croppedPreviewUrl}
                alt={`Prévia de ${label}`}
                className="h-full w-full object-contain p-2"
              />
            ) : (
              <Image
                src={displayImageUrl}
                alt={`Imagem atual de ${label}`}
                fill
                className="object-cover"
              />
            )}
            <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
              <Button
                type="button"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl text-xs font-semibold shadow-md"
              >
                <Camera className="mr-1.5 size-3.5" />
                Alterar {label.toLowerCase()}
              </Button>
            </div>
            {croppedPreviewUrl && (
              <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                <Check className="size-3" />
                Pronta para salvar
              </span>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-full w-full cursor-pointer flex-col items-center justify-center p-4 text-center"
          >
            <div className="bg-primary/10 text-primary mb-2 flex size-11 items-center justify-center rounded-xl">
              <Camera className="size-5" />
            </div>
            <p className="text-foreground text-sm font-semibold">
              Enviar {label.toLowerCase()}
            </p>
            {recommendation && (
              <p className="text-muted-foreground mt-1 text-xs">
                {recommendation}
              </p>
            )}
          </button>
        )}
      </div>

      {/* Action Buttons below preview */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {recommendation && (
          <span className="text-muted-foreground text-xs">
            {recommendation}
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          {imgSrc && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCropModalOpen(true)}
              className="h-8 rounded-lg px-2.5 text-xs"
            >
              <CropIcon className="mr-1.5 size-3.5" />
              Recortar
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="h-8 rounded-lg px-3 text-xs"
          >
            <Camera className="mr-1.5 size-3.5" />
            {displayImageUrl ? 'Trocar' : 'Escolher'}
          </Button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        onChange={onSelectFile}
        className="hidden"
      />

      {/* Dedicated Crop Modal */}
      <Dialog open={isCropModalOpen} onOpenChange={setIsCropModalOpen}>
        <DialogContent className="border-border bg-card max-w-xl gap-4 p-6 sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-card-foreground">
              Recortar {label}
            </DialogTitle>
            <DialogDescription>
              Arraste as bordas para ajustar o enquadramento ideal.
            </DialogDescription>
          </DialogHeader>

          <div className="border-border bg-muted/60 flex max-h-[60vh] w-full items-center justify-center overflow-hidden rounded-xl border p-3">
            {imgSrc && (
              <ReactCrop
                crop={crop}
                onChange={(_, percentCrop) => setCrop(percentCrop)}
                onComplete={c => setCompletedCrop(c)}
                aspect={aspectRatio}
                minWidth={80}
                className="max-h-[54vh]"
              >
                {/** biome-ignore lint/performance/noImgElement: react-image-crop requires a native img element */}
                <img
                  ref={imgRef}
                  alt={`Recortar ${label}`}
                  src={imgSrc}
                  onLoad={onImageLoad}
                  className="max-h-[54vh] max-w-full object-contain"
                />
              </ReactCrop>
            )}
          </div>

          <DialogFooter className="flex-row justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCropModalOpen(false)}
              disabled={isApplyingCrop}
              className="rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleApplyCrop}
              disabled={isApplyingCrop}
              className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl font-semibold"
            >
              {isApplyingCrop ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Processando...
                </>
              ) : (
                <>
                  <Check className="mr-2 size-4" />
                  Aplicar recorte
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
