'use client'

import { Bath, Bed, Car, Square } from 'lucide-react'
import type { PropertyProps } from '@/_types/property'
import { EditPropertyDetails } from './edit-property-details'

interface Props {
  propertyData: PropertyProps
  isOwner: boolean
  isUserAuth: boolean
}

export function PropertyDetails({ propertyData, isOwner, isUserAuth }: Props) {
  if (!propertyData?.characteristics && !isOwner && !isUserAuth) {
    return null
  }
  return (
    <div className="border-border bg-card w-full rounded-2xl border p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-card-foreground text-lg font-bold tracking-tight">
          Características
        </h2>
        {(isOwner || isUserAuth) && (
          <div className="shrink-0">
            <EditPropertyDetails data={propertyData} />
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="bg-secondary/50 flex items-center gap-3 rounded-xl p-3">
          <div className="bg-primary/15 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
            <Square className="size-5" />
          </div>
          <div>
            <p className="text-muted-foreground text-xs font-medium">Área</p>
            <p className="text-card-foreground text-sm font-semibold">
              {propertyData?.characteristics?.area ?? 0} m²
            </p>
          </div>
        </div>
        <div className="bg-secondary/50 flex items-center gap-3 rounded-xl p-3">
          <div className="bg-primary/15 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
            <Bed className="size-5" />
          </div>
          <div>
            <p className="text-muted-foreground text-xs font-medium">Quartos</p>
            <p className="text-card-foreground text-sm font-semibold">
              {propertyData?.characteristics?.bedrooms ?? 0}
            </p>
          </div>
        </div>
        <div className="bg-secondary/50 flex items-center gap-3 rounded-xl p-3">
          <div className="bg-primary/15 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
            <Bath className="size-5" />
          </div>
          <div>
            <p className="text-muted-foreground text-xs font-medium">
              Banheiros
            </p>
            <p className="text-card-foreground text-sm font-semibold">
              {propertyData?.characteristics?.bathrooms ?? 0}
            </p>
          </div>
        </div>
        <div className="bg-secondary/50 flex items-center gap-3 rounded-xl p-3">
          <div className="bg-primary/15 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
            <Car className="size-5" />
          </div>
          <div>
            <p className="text-muted-foreground text-xs font-medium">Vagas</p>
            <p className="text-card-foreground text-sm font-semibold">
              {propertyData?.characteristics?.garageSpots ?? 0}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
