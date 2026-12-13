'use client'

import { Loader2, MapPin, Pencil, Star } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
import { userToggleFeaturedProperty } from '@/actions/properties/user-toggle-featured-property'
import { Button } from '@/components/ui/button'

interface PropertyOwnerBarProps {
  propertyId: string
  slug: string
  initialIsFeatured: boolean
  isBeaconActive: boolean
}

export function PropertyOwnerBar({
  propertyId,
  slug,
  initialIsFeatured,
  isBeaconActive,
}: PropertyOwnerBarProps) {
  const [isFeatured, setIsFeatured] = useState(initialIsFeatured)
  const [isToggling, setIsToggling] = useState(false)

  async function handleToggleFeatured() {
    setIsToggling(true)
    try {
      const result = await userToggleFeaturedProperty({
        propertyId,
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
      setIsToggling(false)
    }
  }

  return (
    <div className="border-primary/25 bg-primary/5 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3">
      <div className="text-primary flex items-center gap-2 text-sm">
        <span className="bg-primary/15 flex size-7 items-center justify-center rounded-lg">
          <Pencil className="size-3.5" />
        </span>
        <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
          <span className="font-bold">Modo de edição ativo</span>
          <span className="text-muted-foreground text-xs">
            Clique nos ícones de edição em cada bloco para atualizar o anúncio.
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleToggleFeatured}
          disabled={isToggling}
          className={`h-8 rounded-lg text-xs font-semibold ${
            isFeatured
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:text-amber-300'
              : 'border-border bg-card text-foreground hover:bg-accent'
          }`}
        >
          {isToggling ? (
            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
          ) : (
            <Star
              className={`mr-1.5 size-3.5 ${isFeatured ? 'fill-current' : ''}`}
            />
          )}
          {isFeatured ? 'Em Destaque' : 'Destacar'}
        </Button>

        <Button
          variant="outline"
          size="sm"
          asChild
          className={`h-8 rounded-lg text-xs font-semibold ${
            isBeaconActive
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
              : 'border-border bg-card text-foreground hover:bg-accent'
          }`}
        >
          <Link href={`/dashboard/imoveis/beacon/${slug}`}>
            <MapPin
              className={`mr-1.5 size-3.5 ${isBeaconActive ? 'fill-current' : ''}`}
            />
            {isBeaconActive ? 'Ativo no Mapa' : 'Ativar no Mapa'}
          </Link>
        </Button>
      </div>
    </div>
  )
}
