'use client'

import {
  ArrowLeft,
  Check,
  Home,
  Loader2,
  MapPin,
  Pencil,
  Radio,
  X,
} from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { startTransition, useState } from 'react'
import { toast } from 'sonner'
import type { PropertyProps } from '@/_types/property'
import {
  createOrUpdatePropertyAddress,
  type PropertyAddressProps,
} from '@/actions/properties/property-create-update-address'
import { userTogglePropertyBeacon } from '@/actions/properties/user-toggle-property-beacon'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { defaultCoordinates } from '@/configs/address/default-coordinates'

const LocationBeaconMap = dynamic(
  () => import('@/components/ui/location-beacon-map'),
  {
    ssr: false,
    loading: () => (
      <div className="bg-muted h-[500px] w-full animate-pulse rounded-3xl" />
    ),
  }
)

interface BeaconContentProps {
  slug: string
  property: PropertyProps
  canEdit: boolean
}

export function BeaconContent({ slug, property, canEdit }: BeaconContentProps) {
  const router = useRouter()
  const [isActive, setIsActive] = useState<boolean>(!!property.isBeaconActive)
  const [isSavingBeacon, setIsSavingBeacon] = useState(false)

  const initialHasLocation = Boolean(property.latitude && property.longitude)
  const [hasLocation, setHasLocation] = useState(initialHasLocation)

  const initialAddress: PropertyAddressProps = {
    address: property.address ?? '',
    neighborhood: property.neighborhood ?? '',
    cep: property.cep ?? '',
    latitude: Number(property.latitude) || defaultCoordinates.latitude,
    longitude: Number(property.longitude) || defaultCoordinates.longitude,
  }

  const [savedAddress, setSavedAddress] =
    useState<PropertyAddressProps>(initialAddress)
  const [formValues, setFormValues] =
    useState<PropertyAddressProps>(initialAddress)
  const [isEditingLocation, setIsEditingLocation] = useState(
    canEdit && !initialHasLocation
  )
  const [isSavingAddress, setIsSavingAddress] = useState(false)
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false)

  const toggle = async () => {
    setIsSavingBeacon(true)
    const nextState = !isActive
    setIsActive(nextState)

    try {
      const result = await userTogglePropertyBeacon({
        propertyId: property.id,
        isBeaconActive: nextState,
      })

      if (!result.success) {
        setIsActive(isActive)
        toast.error(result.message || 'Erro ao salvar. Tente novamente.')
      } else {
        toast.success(
          result.message ||
            (nextState ? 'Imóvel em destaque no mapa!' : 'Destaque removido.')
        )
      }
    } catch {
      setIsActive(isActive)
      toast.error('Erro ao processar a ação. Tente novamente.')
    } finally {
      setIsSavingBeacon(false)
    }
  }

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
      // Keep user-entered address if reverse geocoding fails
    } finally {
      setIsReverseGeocoding(false)
    }
  }

  const handleFieldChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    if (name === 'latitude' || name === 'longitude') {
      const numericValue = Number(value)
      if (!Number.isNaN(numericValue)) {
        setFormValues(prev => ({ ...prev, [name]: numericValue }))
      }
      return
    }
    setFormValues(prev => ({ ...prev, [name]: value }))
  }

  const handleCancelEdit = () => {
    setFormValues(savedAddress)
    setIsEditingLocation(false)
  }

  const handleSaveAddress = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!formValues.address.trim()) {
      toast.error('Informe o endereço do imóvel.')
      return
    }

    setIsSavingAddress(true)
    try {
      const formData = new FormData()
      formData.append('propertyId', property.id)
      formData.append('slug', slug)
      formData.append(
        'address',
        JSON.stringify({
          address: formValues.address.trim(),
          neighborhood: formValues.neighborhood.trim(),
          cep: formValues.cep.trim(),
          latitude: Number(formValues.latitude),
          longitude: Number(formValues.longitude),
        })
      )

      const result = await createOrUpdatePropertyAddress(formData)

      if (!result || !result.success) {
        toast.error('Não foi possível salvar o endereço e o ponto no mapa.')
        return
      }

      const updated: PropertyAddressProps = {
        address: formValues.address.trim(),
        neighborhood: formValues.neighborhood.trim(),
        cep: formValues.cep.trim(),
        latitude: Number(formValues.latitude),
        longitude: Number(formValues.longitude),
      }

      setSavedAddress(updated)
      setFormValues(updated)
      setHasLocation(true)
      setIsEditingLocation(false)
      toast.success('Endereço e ponto no mapa atualizados com sucesso!')
      startTransition(() => {
        router.refresh()
      })
    } catch {
      toast.error('Erro ao salvar o endereço.')
    } finally {
      setIsSavingAddress(false)
    }
  }

  const activeCoords = isEditingLocation ? formValues : savedAddress
  const shouldShowMap = hasLocation || (canEdit && isEditingLocation)

  const propertyMarker = shouldShowMap
    ? [
        {
          id: property.id,
          name: property.title,
          isBeaconActive: isActive,
          category: property.listingType || 'Imóvel',
          logoUrl: property.thumbnail,
          profileSlug: slug,
          businessAddresses: [
            {
              latitude: activeCoords.latitude,
              longitude: activeCoords.longitude,
              title: property.title,
              address: activeCoords.address,
              neighborhood: activeCoords.neighborhood,
              cep: activeCoords.cep,
            },
          ],
        },
      ]
    : []

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
      {/* Header */}
      <div>
        <Link
          href="/dashboard/imoveis"
          className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-2 text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="size-4" />
          Voltar para Meus Imóveis
        </Link>

        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="bg-primary/10 text-primary mb-2.5 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[10px] font-bold tracking-widest uppercase">
              <MapPin className="size-3.5" />
              Visibilidade no Mapa
            </div>
            <h1 className="text-foreground text-2xl font-black tracking-tight md:text-3xl">
              Seu imóvel no mapa
            </h1>
            <p className="text-muted-foreground mt-1.5 text-sm font-medium">
              Escolha se este imóvel deve aparecer no mapa em tempo real e
              ajuste o endereço ou a posição do pino quando precisar.
            </p>
          </div>

          {hasLocation && isActive && (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
              </span>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                Você está em destaque no mapa
              </span>
            </div>
          )}
        </div>
      </div>

      {!shouldShowMap ? (
        <div className="border-border bg-card flex h-[360px] flex-col items-center justify-center rounded-3xl border border-dashed p-8 text-center">
          <div className="bg-secondary mb-4 flex size-16 items-center justify-center rounded-full">
            <MapPin className="text-muted-foreground size-8" />
          </div>
          <h3 className="text-foreground text-lg font-bold">
            Localização não definida
          </h3>
          <p className="text-muted-foreground mt-2 max-w-md text-sm">
            Para aparecer no mapa, defina o endereço e a localização deste
            imóvel.
          </p>
          {canEdit ? (
            <Button
              type="button"
              onClick={() => setIsEditingLocation(true)}
              className="bg-primary text-primary-foreground hover:bg-primary/90 mt-6 rounded-xl px-6 font-bold"
            >
              <MapPin className="mr-2 size-4" />
              Definir ponto no mapa
            </Button>
          ) : (
            <Link
              href={`/imoveis/${slug}`}
              className="bg-primary text-primary-foreground hover:bg-primary/90 mt-6 rounded-xl px-6 py-2.5 text-sm font-bold transition-colors"
            >
              Ver Imóvel
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Map */}
          <div className="lg:col-span-2">
            <LocationBeaconMap
              businesses={propertyMarker}
              centerLat={activeCoords.latitude}
              centerLng={activeCoords.longitude}
              zoom={16}
              isEditable={canEdit && isEditingLocation}
              onLocationChange={handleLocationPick}
            />
          </div>

          {/* Sidebar */}
          <div className="flex flex-col gap-4">
            {/* Beacon Toggle Card */}
            <div
              className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 transition-all ${
                isActive
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-border bg-card'
              }`}
            >
              {isActive && (
                <div className="absolute top-0 right-0 rounded-bl-xl bg-emerald-600 px-3 py-1 text-[10px] font-bold tracking-widest text-white uppercase">
                  Transmissão Ativa
                </div>
              )}

              <div className="mb-4 flex items-center gap-3">
                <div
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                    isActive
                      ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                      : 'bg-primary/10 text-primary'
                  }`}
                >
                  <Home className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-foreground truncate text-sm font-bold">
                    {property.title}
                  </h3>
                  <p className="text-muted-foreground line-clamp-1 text-xs">
                    {savedAddress.address || 'Endereço não definido'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={toggle}
                disabled={isSavingBeacon || !hasLocation}
                className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-primary text-primary-foreground hover:bg-primary/90'
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                {isSavingBeacon ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="size-4 animate-spin" />
                    Salvando...
                  </span>
                ) : isActive ? (
                  <>
                    <Radio className="size-4 animate-pulse" />
                    Ocultar do Mapa
                  </>
                ) : (
                  <>
                    <MapPin className="size-4" />
                    Aparecer no Mapa
                  </>
                )}
              </button>
            </div>

            {/* Owner Address & Pin Editor Card */}
            {canEdit && (
              <div className="border-border bg-card rounded-2xl border p-5 shadow-xs">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h4 className="text-card-foreground text-sm font-bold">
                    Endereço e ponto no mapa
                  </h4>
                  {!isEditingLocation && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditingLocation(true)}
                      className="h-8 rounded-lg px-2.5 text-xs font-semibold"
                    >
                      <Pencil className="mr-1.5 size-3.5" />
                      Editar
                    </Button>
                  )}
                </div>

                {!isEditingLocation ? (
                  <div className="text-muted-foreground space-y-1 text-xs">
                    <p className="text-foreground text-sm font-semibold">
                      {savedAddress.address || 'Endereço não informado'}
                    </p>
                    <p>
                      {[savedAddress.neighborhood, 'Carangola/MG']
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                    {savedAddress.cep && <p>CEP: {savedAddress.cep}</p>}
                  </div>
                ) : (
                  <form onSubmit={handleSaveAddress} className="space-y-3">
                    {isReverseGeocoding && (
                      <div className="bg-primary/10 text-primary flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs">
                        <Loader2 className="size-3.5 animate-spin" />
                        Atualizando endereço pelo ponto...
                      </div>
                    )}

                    <div className="space-y-1">
                      <label
                        htmlFor="beacon-address"
                        className="text-muted-foreground text-xs font-medium"
                      >
                        Endereço (rua e número)
                      </label>
                      <Input
                        id="beacon-address"
                        name="address"
                        value={formValues.address}
                        onChange={handleFieldChange}
                        placeholder="Rua Pedro de Oliveira, 123"
                        className="h-9 text-sm"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label
                          htmlFor="beacon-neighborhood"
                          className="text-muted-foreground text-xs font-medium"
                        >
                          Bairro
                        </label>
                        <Input
                          id="beacon-neighborhood"
                          name="neighborhood"
                          value={formValues.neighborhood}
                          onChange={handleFieldChange}
                          placeholder="Centro"
                          className="h-9 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="beacon-cep"
                          className="text-muted-foreground text-xs font-medium"
                        >
                          CEP
                        </label>
                        <Input
                          id="beacon-cep"
                          name="cep"
                          value={formValues.cep}
                          onChange={handleFieldChange}
                          placeholder="36800-000"
                          className="h-9 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label
                          htmlFor="beacon-lat"
                          className="text-muted-foreground text-xs font-medium"
                        >
                          Latitude
                        </label>
                        <Input
                          id="beacon-lat"
                          type="number"
                          step="any"
                          name="latitude"
                          value={formValues.latitude}
                          onChange={handleFieldChange}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="beacon-lng"
                          className="text-muted-foreground text-xs font-medium"
                        >
                          Longitude
                        </label>
                        <Input
                          id="beacon-lng"
                          type="number"
                          step="any"
                          name="longitude"
                          value={formValues.longitude}
                          onChange={handleFieldChange}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex gap-2 pt-1">
                      <Button
                        type="submit"
                        size="sm"
                        disabled={isSavingAddress}
                        className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 flex-1 rounded-lg text-xs font-semibold"
                      >
                        {isSavingAddress ? (
                          <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                        ) : (
                          <Check className="mr-1.5 size-3.5" />
                        )}
                        Salvar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCancelEdit}
                        disabled={isSavingAddress}
                        className="h-9 rounded-lg px-3 text-xs"
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            )}

            <div className="border-border bg-secondary/40 rounded-2xl border p-5">
              <h4 className="text-foreground mb-2 text-sm font-bold">
                Como funciona o Beacon?
              </h4>
              <p className="text-muted-foreground text-xs leading-relaxed">
                O Beacon é um sinalizador em tempo real. Quando ativo, seu
                imóvel fica visível no mapa interativo para qualquer pessoa
                pesquisando na sua região. Use para atrair visitas imediatas.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
