'use client'

import { Car, MapPin } from 'lucide-react'

import type { PropertyProps } from '@/_types/property'
import { Link } from '@/components/ui/link'
import {
  generateGoogleMapsLinkByAddress,
  generateGoogleMapsLinkByCoords,
} from '@/utils/generate-link-route-google-maps'
import { EditPropertyAddresses } from './edit-property-address'

interface Props {
  propertyData: PropertyProps
  isOwner: boolean
  isUserAuth: boolean
}

export function PropertyAddress({ propertyData, isOwner, isUserAuth }: Props) {
  const fullAddress = `${propertyData?.address}, ${propertyData?.neighborhood}, Carangola - MG, ${propertyData?.cep}`

  const itemMapsLink =
    propertyData?.latitude && propertyData?.longitude
      ? generateGoogleMapsLinkByCoords({
          latitude: Number(propertyData?.latitude),
          longitude: Number(propertyData?.longitude),
        })
      : generateGoogleMapsLinkByAddress(fullAddress)

  const locationLine = [propertyData?.neighborhood?.trim(), 'Carangola/MG']
    .filter(Boolean)
    .join(', ')

  return (
    <div className="border-border bg-card w-full rounded-2xl border p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-card-foreground text-lg font-bold tracking-tight">
          Endereço
        </h2>
        {(isOwner || isUserAuth) && (
          <div className="shrink-0">
            <EditPropertyAddresses data={propertyData} />
          </div>
        )}
      </div>

      {propertyData?.address ? (
        <div className="border-border/70 bg-secondary/40 flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="bg-primary/15 text-primary mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl">
              <MapPin className="size-4" />
            </div>
            <div className="text-muted-foreground flex flex-1 flex-col">
              <p className="text-foreground text-sm font-semibold">
                {propertyData.address}
              </p>
              <p className="mt-0.5 text-xs">{locationLine}</p>
              {propertyData.cep && (
                <p className="mt-0.5 text-xs">CEP: {propertyData.cep}</p>
              )}
            </div>
          </div>

          <Link
            variant="default"
            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 w-full shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold shadow-xs transition sm:w-fit"
            href={itemMapsLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Car className="size-4" />
            Como chegar
          </Link>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          Nenhum endereço informado.
        </p>
      )}
    </div>
  )
}
