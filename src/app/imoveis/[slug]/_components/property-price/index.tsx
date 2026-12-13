'use client'

import type { PropertyProps } from '@/_types/property'
import { formatPrice } from '@/utils/format-price'
import { EditPropertyPrice } from './edit-property-price'

interface Props {
  propertyData: PropertyProps
  isOwner: boolean
  isUserAuth: boolean
}

export function PropertyPrice({ propertyData, isOwner, isUserAuth }: Props) {
  const isRent = propertyData.listingType === 'Aluguel'

  return (
    <div className="flex w-full items-center justify-between gap-3">
      <div>
        <p className="text-muted-foreground mb-0.5 text-xs font-medium tracking-wider uppercase">
          {isRent ? 'Valor do aluguel' : 'Valor de venda'}
        </p>
        <div className="text-primary flex items-baseline gap-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <span>{formatPrice(Number(propertyData.price))}</span>
          {isRent && (
            <span className="text-muted-foreground text-sm font-medium">
              /mês
            </span>
          )}
        </div>
      </div>
      {(isOwner || isUserAuth) && (
        <div className="shrink-0">
          <EditPropertyPrice data={propertyData} />
        </div>
      )}
    </div>
  )
}
