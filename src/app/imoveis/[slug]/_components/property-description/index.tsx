'use client'

import type { PropertyProps } from '@/_types/property'
import { EditPropertyDescription } from './edit-property-description'

interface Props {
  propertyData: PropertyProps
  isOwner: boolean
  isUserAuth: boolean
}

export function PropertyDescription({
  propertyData,
  isOwner,
  isUserAuth,
}: Props) {
  return (
    <div className="border-border bg-card w-full rounded-2xl border p-5 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-card-foreground text-lg font-bold tracking-tight">
          Descrição do Imóvel
        </h2>
        {(isOwner || isUserAuth) && (
          <div className="shrink-0">
            <EditPropertyDescription data={propertyData} />
          </div>
        )}
      </div>
      <p className="text-muted-foreground text-sm leading-relaxed whitespace-pre-wrap">
        {propertyData?.description || 'Nenhuma descrição fornecida.'}
      </p>
    </div>
  )
}
