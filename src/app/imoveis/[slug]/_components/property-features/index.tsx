'use client'

import { Check } from 'lucide-react'
import type { PropertyProps } from '@/_types/property'

import { EditPropertyFeatures } from './edit-property-features'

interface Props {
  propertyData: PropertyProps
  isOwner: boolean
  isUserAuth: boolean
}

export function PropertyFeatures({ propertyData, isOwner, isUserAuth }: Props) {
  const hasFeatures = Boolean(propertyData?.features?.length)
  if (!hasFeatures && !isOwner && !isUserAuth) return null

  return (
    <div className="border-border bg-card w-full rounded-2xl border p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-card-foreground text-lg font-bold tracking-tight">
          Diferenciais
        </h2>
        {(isOwner || isUserAuth) && (
          <div className="shrink-0">
            <EditPropertyFeatures data={propertyData} />
          </div>
        )}
      </div>
      {hasFeatures ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {propertyData?.features?.map((feature, index) => (
            <div
              key={String(index)}
              className="border-border/60 bg-secondary/50 hover:bg-accent flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 transition-colors"
            >
              <div className="bg-primary/15 text-primary flex shrink-0 items-center justify-center rounded-full p-1">
                <Check className="size-3.5" strokeWidth={3} />
              </div>
              <span className="text-card-foreground text-sm font-medium">
                {feature}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          Nenhum diferencial cadastrado ainda.
        </p>
      )}
    </div>
  )
}
