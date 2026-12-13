'use client'

import type { PropertyProps } from '@/_types/property'
import { ShareButton } from '@/app/business/[slug]/_components/like-share-buttons/share-button'
import { EditPropertyActionCard } from './edit-property-action'
import { PropertyContactModal } from './property-contact-modal'

interface Props {
  propertyData: PropertyProps
  isOwner: boolean
  isUserAuth: boolean
}

export function PropertyAction({ propertyData, isOwner, isUserAuth }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <div className="border-primary/25 from-primary/10 via-card to-card w-full rounded-2xl border bg-linear-to-br p-5 shadow-xs">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="text-card-foreground text-lg font-bold tracking-tight">
            Tem interesse?
          </h2>
          {(isOwner || isUserAuth) && (
            <div className="shrink-0">
              <EditPropertyActionCard data={propertyData} />
            </div>
          )}
        </div>

        <p className="text-muted-foreground mb-4 text-sm leading-relaxed">
          Entre em contato diretamente e garanta a melhor negociação para este
          imóvel.
        </p>
        <PropertyContactModal property={propertyData} />
      </div>
      <div className="flex w-full justify-center">
        <ShareButton />
      </div>
    </div>
  )
}
