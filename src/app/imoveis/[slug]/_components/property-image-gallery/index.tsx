'use client'

import { Image as ImageIcon } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useState } from 'react'

import type { PropertyImage, PropertyProps } from '@/_types/property'
import { EditPropertyGallery } from './edit-property-gallery'
import { PropertyThumbList } from './property-thumb-list'

interface PropertyImageGalleryProps {
  propertyData?: PropertyProps
  title: string
  propertyId: string
  isOwner: boolean
}

export function PropertyImageGallery({
  propertyData,
  title,
  isOwner,
}: PropertyImageGalleryProps) {
  const images = propertyData?.images
  const [selectedImage, setSelectedImage] = useState<PropertyImage>(
    images?.[0] ?? ({} as PropertyImage)
  )

  useEffect(() => {
    if (images && images.length > 0) {
      setSelectedImage(images[0])
    }
  }, [images])

  if (!images || images.length === 0) {
    return (
      <div className="border-border bg-card relative flex aspect-16/10 w-full items-center justify-center rounded-2xl border shadow-xs">
        <div className="absolute top-3 right-3 z-10">
          <EditPropertyGallery
            propertyData={propertyData}
            isOwner={isOwner}
            aspectRatio={16 / 9}
          />
        </div>
        <div className="text-muted-foreground flex flex-col items-center gap-2">
          <div className="bg-primary/10 text-primary flex size-14 items-center justify-center rounded-2xl">
            <ImageIcon className="size-7" />
          </div>
          <p className="text-foreground text-sm font-semibold">
            Nenhuma imagem cadastrada
          </p>
          {isOwner && (
            <p className="text-muted-foreground text-xs">
              Adicione fotos para destacar seu imóvel nas buscas.
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="relative w-full">
      <div className="group absolute top-3 right-3 z-30">
        <EditPropertyGallery
          propertyData={propertyData}
          isOwner={isOwner}
          aspectRatio={16 / 9}
        />
      </div>
      <div className="border-border bg-muted relative aspect-video w-full overflow-hidden rounded-2xl border shadow-xs">
        <Image
          key={selectedImage?.url}
          src={selectedImage?.url}
          alt={`Imagem principal de ${title}`}
          fill
          className="object-cover transition-opacity duration-300"
          priority
          sizes="(max-width: 1024px) 100vw, 66vw"
        />
      </div>

      {images?.length > 1 && (
        <PropertyThumbList
          onSelectImage={setSelectedImage}
          selectedImage={selectedImage}
          title={title}
        />
      )}
    </div>
  )
}
