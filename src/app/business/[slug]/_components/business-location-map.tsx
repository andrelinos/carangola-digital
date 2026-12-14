'use client'

import { Car, Check, Loader2, MapPin, Pencil, X } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { startTransition, useState } from 'react'
import { toast } from 'sonner'
import type {
  BusinessAddressProps,
  ProfileDataProps,
} from '@/_types/profile-data'
import { createBusinessAddress } from '@/actions/business/create-business-address'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Link } from '@/components/ui/link'
import { defaultCoordinates } from '@/configs/address/default-coordinates'
import {
  generateGoogleMapsLinkByAddress,
  generateGoogleMapsLinkByCoords,
} from '@/utils/generate-link-route-google-maps'

const LocationBeaconMap = dynamic(
  () => import('@/components/ui/location-beacon-map'),
  {
    ssr: false,
    loading: () => (
      <div className="bg-muted h-[240px] w-full animate-pulse rounded-2xl sm:h-[300px] lg:h-[340px]" />
    ),
  }
)

interface BusinessLocationMapProps {
  profileData: ProfileDataProps
  canEdit: boolean
}

export function BusinessLocationMap({
  profileData,
  canEdit,
}: BusinessLocationMapProps) {
  const router = useRouter()

  const initialAddresses: BusinessAddressProps[] = Array.isArray(
    profileData.businessAddresses
  )
    ? profileData.businessAddresses
    : []

  const [addresses, setAddresses] =
    useState<BusinessAddressProps[]>(initialAddresses)
  const [selectedIndex, setSelectedIndex] = useState(0)

  const currentAddress = addresses[selectedIndex]
  const hasLocation = Boolean(
    currentAddress?.latitude && currentAddress?.longitude
  )

  const [formValues, setFormValues] = useState<BusinessAddressProps>(() => ({
    title: currentAddress?.title || 'Principal',
    address: currentAddress?.address || '',
    neighborhood: currentAddress?.neighborhood || '',
    cep: currentAddress?.cep || '',
    latitude: Number(currentAddress?.latitude) || defaultCoordinates.latitude,
    longitude:
      Number(currentAddress?.longitude) || defaultCoordinates.longitude,
  }))

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false)

  if (!hasLocation && !canEdit) {
    return null
  }

  const handleSelectAddress = (index: number) => {
    setSelectedIndex(index)
    const target = addresses[index]
    setFormValues({
      title: target?.title || `Unidade ${index + 1}`,
      address: target?.address || '',
      neighborhood: target?.neighborhood || '',
      cep: target?.cep || '',
      latitude: Number(target?.latitude) || defaultCoordinates.latitude,
      longitude: Number(target?.longitude) || defaultCoordinates.longitude,
    })
  }

  const activeCoords = isEditing
    ? formValues
    : {
        ...formValues,
        address: currentAddress?.address || '',
        neighborhood: currentAddress?.neighborhood || '',
        cep: currentAddress?.cep || '',
        latitude:
          Number(currentAddress?.latitude) || defaultCoordinates.latitude,
        longitude:
          Number(currentAddress?.longitude) || defaultCoordinates.longitude,
      }

  const locationLine = [activeCoords.neighborhood.trim(), 'Carangola/MG']
    .filter(Boolean)
    .join(', ')

  const mapsHref = hasLocation
    ? generateGoogleMapsLinkByCoords({
        latitude: activeCoords.latitude,
        longitude: activeCoords.longitude,
      })
    : generateGoogleMapsLinkByAddress(
        `${activeCoords.address}, ${locationLine}`
      )

  const handleLocationPick = async (coords: [number, number]) => {
    const [latitude, longitude] = coords
    setFormValues(prev => ({ ...prev, latitude, longitude }))
    setIsReverseGeocoding(true)

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
      )
      const data = await response.json()

      if (data?.address) {
        setFormValues(prev => ({
          ...prev,
          address: data.address.road || prev.address,
          neighborhood:
            data.address.suburb ||
            data.address.neighbourhood ||
            prev.neighborhood,
          cep: data.address.postcode || prev.cep,
        }))
      }
    } catch {
      // Keep manual fields if reverse geocoding fails
    } finally {
      setIsReverseGeocoding(false)
    }
  }

  const handleFieldChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setFormValues(prev => ({ ...prev, [name]: value }))
  }

  const handleCancel = () => {
    handleSelectAddress(selectedIndex)
    setIsEditing(false)
  }

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!profileData.id) {
      toast.error('ID do negócio não encontrado.')
      return
    }

    if (!formValues.address.trim()) {
      toast.error('Informe o endereço do estabelecimento.')
      return
    }

    setIsSaving(true)
    try {
      const updatedAddress: BusinessAddressProps = {
        title: formValues.title.trim() || 'Principal',
        address: formValues.address.trim(),
        neighborhood: formValues.neighborhood.trim(),
        cep: formValues.cep.trim(),
        latitude: Number(formValues.latitude),
        longitude: Number(formValues.longitude),
      }

      const nextAddresses =
        addresses.length > 0
          ? addresses.map((item, idx) =>
              idx === selectedIndex ? updatedAddress : item
            )
          : [updatedAddress]

      const formData = new FormData()
      formData.append('profileId', profileData.id)
      formData.append('addresses', JSON.stringify(nextAddresses))

      const result = await createBusinessAddress(formData)

      if (!result?.success) {
        toast.error('Não foi possível salvar a localização.')
        return
      }

      setAddresses(nextAddresses)
      setFormValues(updatedAddress)
      setIsEditing(false)
      toast.success('Localização atualizada com sucesso!')
      startTransition(() => {
        router.refresh()
      })
    } catch {
      toast.error('Erro ao salvar localização.')
    } finally {
      setIsSaving(false)
    }
  }

  const businessMarker = [
    {
      id: `${profileData.id}-${selectedIndex}`,
      name: profileData.name,
      isBeaconActive: Boolean(
        profileData.isBeaconActive ||
          (profileData.beaconActiveIndexes &&
            profileData.beaconActiveIndexes.length > 0)
      ),
      category: profileData.category,
      logoUrl: profileData.logoImageUrl,
      businessAddresses: [
        {
          latitude: activeCoords.latitude,
          longitude: activeCoords.longitude,
          title: activeCoords.title,
          address: activeCoords.address,
          neighborhood: activeCoords.neighborhood,
          cep: activeCoords.cep,
        },
      ],
    },
  ]

  return (
    <section id="mapa-negocio" className="container mx-auto px-4 pb-10">
      <div className="border-border bg-card w-full rounded-2xl border p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="bg-primary/15 text-primary flex size-9 shrink-0 items-center justify-center rounded-xl">
              <MapPin className="size-4" />
            </div>
            <div>
              <h2 className="text-card-foreground text-lg font-bold tracking-tight">
                Localização no mapa
              </h2>
              <p className="text-muted-foreground text-xs">
                {activeCoords.address
                  ? `${activeCoords.address} — ${locationLine}`
                  : 'Defina o endereço e a posição exata no mapa.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {addresses.length > 1 && !isEditing && (
              <div className="flex flex-wrap gap-1.5">
                {addresses.map((addr, idx) => (
                  <Button
                    key={`${addr.title}-${addr.address}-${addr.cep}`}
                    type="button"
                    size="sm"
                    variant={idx === selectedIndex ? 'default' : 'outline'}
                    onClick={() => handleSelectAddress(idx)}
                    className="h-8 rounded-lg px-2.5 text-xs"
                  >
                    {addr.title || `Unidade ${idx + 1}`}
                  </Button>
                ))}
              </div>
            )}

            {canEdit && !isEditing && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
                className="h-9 rounded-lg text-xs font-semibold"
              >
                <Pencil className="mr-1.5 size-3.5" />
                {hasLocation ? 'Ajustar ponto e endereço' : 'Definir ponto'}
              </Button>
            )}

            {hasLocation && !isEditing && (
              <Link
                variant="default"
                className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold shadow-xs transition"
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Car className="size-4" />
                Como chegar
              </Link>
            )}
          </div>
        </div>

        {!hasLocation && !isEditing ? (
          <div className="border-border bg-secondary/40 flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-10 text-center">
            <MapPin className="text-muted-foreground mb-2 size-7" />
            <p className="text-foreground text-sm font-semibold">
              Nenhum ponto definido no mapa
            </p>
            <p className="text-muted-foreground mt-1 max-w-md text-xs">
              Defina a localização exata para exibir o mapa no perfil e ativar o
              destaque no mapa da cidade.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => setIsEditing(true)}
              className="bg-primary text-primary-foreground hover:bg-primary/90 mt-4 h-9 rounded-lg px-4 text-xs font-semibold"
            >
              <MapPin className="mr-1.5 size-3.5" />
              Definir ponto no mapa
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <LocationBeaconMap
              businesses={businessMarker}
              centerLat={activeCoords.latitude}
              centerLng={activeCoords.longitude}
              zoom={18}
              isStatic={!isEditing}
              isEditable={canEdit && isEditing}
              heightClassName={
                isEditing
                  ? 'h-[300px] sm:h-[360px] lg:h-[400px]'
                  : 'h-[240px] sm:h-[300px] lg:h-[340px]'
              }
              onLocationChange={handleLocationPick}
            />

            {canEdit && isEditing && (
              <form
                onSubmit={handleSave}
                className="border-border bg-secondary/30 rounded-xl border p-4"
              >
                {isReverseGeocoding && (
                  <div className="bg-primary/10 text-primary mb-3 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs">
                    <Loader2 className="size-3.5 animate-spin" />
                    Atualizando endereço pelo ponto selecionado...
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-1 sm:col-span-2">
                    <label
                      htmlFor="business-map-address"
                      className="text-muted-foreground text-xs font-medium"
                    >
                      Endereço (rua e número)
                    </label>
                    <Input
                      id="business-map-address"
                      name="address"
                      value={formValues.address}
                      onChange={handleFieldChange}
                      placeholder="Rua Pedro de Oliveira, 123"
                      className="bg-card h-9 text-sm"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="business-map-neighborhood"
                      className="text-muted-foreground text-xs font-medium"
                    >
                      Bairro
                    </label>
                    <Input
                      id="business-map-neighborhood"
                      name="neighborhood"
                      value={formValues.neighborhood}
                      onChange={handleFieldChange}
                      placeholder="Centro"
                      className="bg-card h-9 text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="business-map-cep"
                      className="text-muted-foreground text-xs font-medium"
                    >
                      CEP
                    </label>
                    <Input
                      id="business-map-cep"
                      name="cep"
                      value={formValues.cep}
                      onChange={handleFieldChange}
                      placeholder="36800-000"
                      className="bg-card h-9 text-sm"
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-muted-foreground text-xs">
                    Coordenadas: {formValues.latitude.toFixed(5)},{' '}
                    {formValues.longitude.toFixed(5)}
                  </p>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCancel}
                      disabled={isSaving}
                      className="h-9 rounded-lg px-3 text-xs"
                    >
                      <X className="mr-1 size-3.5" />
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isSaving}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-lg px-4 text-xs font-semibold"
                    >
                      {isSaving ? (
                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      ) : (
                        <Check className="mr-1.5 size-3.5" />
                      )}
                      Salvar localização
                    </Button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
