'use client'

import type { PropertyProps } from '@/_types/property'
import { EditPropertyTitle } from './edit-property-title'

interface Props {
  propertyData: PropertyProps
  isOwner: boolean
  isUserAuth: boolean
}

export function PropertyTitle({ propertyData, isOwner, isUserAuth }: Props) {
  return (
    <div className="flex w-full items-start justify-between gap-3">
      <h1 className="text-card-foreground text-2xl leading-tight font-extrabold tracking-tight break-words sm:text-3xl">
        {propertyData?.title}
      </h1>
      {(isOwner || isUserAuth) && (
        <div className="shrink-0">
          <EditPropertyTitle data={propertyData} />
        </div>
      )}
    </div>
  )
}
