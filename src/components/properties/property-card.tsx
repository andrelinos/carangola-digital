'use client'

import { motion } from 'framer-motion'
import { ArrowRight, Bath, Bed, MapPin, Maximize2 } from 'lucide-react'
import Link from 'next/link'
import type { PropertyProps } from '@/_types/property'
import { Badge } from '@/components/ui/badge'
import { SafeImage } from '@/components/ui/safe-image'
import { cn } from '@/lib/utils'
import { formatPrice } from '@/utils/format-price'

interface PropertyCardProps {
  property: PropertyProps
  className?: string
}

export function PropertyCard({ property, className }: PropertyCardProps) {
  const formattedPrice = formatPrice(property.price, {
    defaultOnInvalid: 'Consultar',
  })
  const locationLabel = [property.neighborhood, property.city || 'Carangola/MG']
    .filter(Boolean)
    .join(', ')

  const thumbnail =
    property.thumbnail || property.images?.[0]?.url || '/default-property.webp'

  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'group bg-card hover:border-primary/50 relative flex h-full flex-col overflow-hidden rounded-2xl border shadow-sm transition-all hover:shadow-xl',
        className
      )}
    >
      {/* Listing Type Badge */}
      <div className="absolute top-4 left-4 z-20">
        <Badge
          variant={property.listingType === 'Aluguel' ? 'secondary' : 'default'}
          className="border-none px-3 py-1 text-[10px] font-bold tracking-wider uppercase shadow-sm"
        >
          {property.listingType}
        </Badge>
      </div>

      {/* Property Image */}
      <div className="relative h-56 w-full overflow-hidden">
        <SafeImage
          src={thumbnail}
          alt={property.title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-110"
        />
        {/* Price Overlay */}
        <div className="absolute bottom-0 left-0 w-full bg-linear-to-t from-black/60 to-transparent p-4">
          <div className="text-xl font-bold text-white">
            {formattedPrice}
            {property.listingType === 'Aluguel' && (
              <span className="ml-1 text-sm font-normal">/mês</span>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2">
          <h3 className="text-foreground group-hover:text-primary line-clamp-1 text-lg font-bold transition-colors">
            {property.title}
          </h3>
          <div className="text-muted-foreground mt-1 flex items-center gap-1 text-xs">
            <MapPin className="text-primary/60 size-3" />
            <span className="truncate">{locationLabel}</span>
          </div>
        </div>

        {/* Characteristics */}
        <div className="border-border text-muted-foreground mt-4 flex items-center justify-between border-y py-4">
          <div className="flex flex-col items-center gap-1">
            <div className="text-foreground flex items-center gap-1.5">
              <Bed className="text-primary/60 size-4" />
              <span className="text-sm font-semibold">
                {property.characteristics?.bedrooms ?? 0}
              </span>
            </div>
            <span className="text-[10px] uppercase">Quartos</span>
          </div>
          <div className="flex flex-col items-center gap-1 border-x px-6">
            <div className="text-foreground flex items-center gap-1.5">
              <Bath className="text-primary/60 size-4" />
              <span className="text-sm font-semibold">
                {property.characteristics?.bathrooms ?? 0}
              </span>
            </div>
            <span className="text-[10px] uppercase">Banheiros</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="text-foreground flex items-center gap-1.5">
              <Maximize2 className="text-primary/60 size-4" />
              <span className="text-sm font-semibold">
                {property.characteristics?.area ?? 0}m²
              </span>
            </div>
            <span className="text-[10px] uppercase">Área</span>
          </div>
        </div>

        {/* Action */}
        <div className="mt-5 flex items-center justify-between">
          <span className="text-muted-foreground text-xs">{property.type}</span>
          <Link
            href={`/imoveis/${property.slug}`}
            className="text-primary inline-flex items-center gap-1.5 text-sm font-bold transition-all hover:gap-2"
          >
            Ver detalhes
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </motion.div>
  )
}
