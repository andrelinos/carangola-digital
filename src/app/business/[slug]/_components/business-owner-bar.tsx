'use client'

import { Loader2, MapPin, Pencil, Star } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { updateBeaconState } from '@/actions/business/update-beacon-state'
import { userToggleFeaturedBusiness } from '@/actions/business/user-toggle-featured-business'
import { Button } from '@/components/ui/button'

interface BusinessOwnerBarProps {
  profileId: string
  initialIsFeatured: boolean
  initialIsBeaconActive: boolean
  hasLocation: boolean
}

export function BusinessOwnerBar({
  profileId,
  initialIsFeatured,
  initialIsBeaconActive,
  hasLocation,
}: BusinessOwnerBarProps) {
  const [isFeatured, setIsFeatured] = useState(initialIsFeatured)
  const [isTogglingFeatured, setIsTogglingFeatured] = useState(false)

  const [isBeaconActive, setIsBeaconActive] = useState(initialIsBeaconActive)
  const [isTogglingBeacon, setIsTogglingBeacon] = useState(false)

  async function handleToggleFeatured() {
    setIsTogglingFeatured(true)
    try {
      const result = await userToggleFeaturedBusiness({
        profileId,
        isFeatured: !isFeatured,
      })

      if (result.success) {
        setIsFeatured(!isFeatured)
        toast.success(result.message)
      } else {
        toast.error(result.message || 'Erro ao atualizar destaque.')
      }
    } catch {
      toast.error('Erro inesperado ao atualizar destaque.')
    } finally {
      setIsTogglingFeatured(false)
    }
  }

  async function handleToggleBeacon() {
    if (!hasLocation && !isBeaconActive) {
      toast.info('Defina primeiro o ponto no mapa ao final da página.')
      document
        .getElementById('mapa-negocio')
        ?.scrollIntoView({ behavior: 'smooth' })
      return
    }

    setIsTogglingBeacon(true)
    const nextState = !isBeaconActive
    setIsBeaconActive(nextState)

    try {
      const result = await updateBeaconState(profileId, nextState ? [0] : [])

      if (result.success) {
        toast.success(
          nextState ? 'Negócio ativado no mapa!' : 'Negócio ocultado do mapa.'
        )
      } else {
        setIsBeaconActive(!nextState)
        toast.error(result.error || 'Erro ao atualizar visibilidade no mapa.')
      }
    } catch {
      setIsBeaconActive(!nextState)
      toast.error('Erro inesperado ao atualizar visibilidade no mapa.')
    } finally {
      setIsTogglingBeacon(false)
    }
  }

  return (
    <div className="container mx-auto px-4 pt-4">
      <div className="border-primary/25 bg-primary/5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3">
        <div className="text-primary flex items-center gap-2 text-sm">
          <span className="bg-primary/15 flex size-7 items-center justify-center rounded-lg">
            <Pencil className="size-3.5" />
          </span>
          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
            <span className="font-bold">Modo de edição ativo</span>
            <span className="text-muted-foreground text-xs">
              Edite cada bloco diretamente ou ative o destaque e o mapa abaixo.
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleToggleFeatured}
            disabled={isTogglingFeatured}
            className={`h-8 rounded-lg text-xs font-semibold ${
              isFeatured
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:text-amber-300'
                : 'border-border bg-card text-foreground hover:bg-accent'
            }`}
          >
            {isTogglingFeatured ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <Star
                className={`mr-1.5 size-3.5 ${isFeatured ? 'fill-current' : ''}`}
              />
            )}
            {isFeatured ? 'Em Destaque' : 'Destacar'}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleToggleBeacon}
            disabled={isTogglingBeacon}
            className={`h-8 rounded-lg text-xs font-semibold ${
              isBeaconActive
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                : 'border-border bg-card text-foreground hover:bg-accent'
            }`}
          >
            {isTogglingBeacon ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <MapPin
                className={`mr-1.5 size-3.5 ${isBeaconActive ? 'fill-current' : ''}`}
              />
            )}
            {isBeaconActive ? 'No Mapa' : 'Ativar no Mapa'}
          </Button>
        </div>
      </div>
    </div>
  )
}
