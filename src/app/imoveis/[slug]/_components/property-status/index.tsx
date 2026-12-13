'use client'

import type { PropertyProps } from '@/_types/property'
import { EditPropertyStatus } from './edit-property-status'

// O EditPropertyStatus não é usado nesta versão simples
// import { EditPropertyStatus } from './edit-property-status'

interface Props {
  propertyData: PropertyProps
  isOwner: boolean
  isUserAuth: boolean
}

// Mapeamento para cores e textos (MUITO mais fácil de manter)
const statusConfig = {
  Disponível: {
    dot: 'bg-emerald-500',
    bgStatus: 'border-emerald-500/25 bg-emerald-500/10',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
  Vendido: {
    dot: 'bg-rose-500',
    bgStatus: 'border-rose-500/25 bg-rose-500/10',
    text: 'text-rose-700 dark:text-rose-300',
  },
  Alugado: {
    dot: 'bg-primary',
    bgStatus: 'border-primary/25 bg-primary/10',
    text: 'text-primary',
  },
  Pendente: {
    dot: 'bg-amber-500',
    bgStatus: 'border-amber-500/25 bg-amber-500/10',
    text: 'text-amber-700 dark:text-amber-300',
  },
}

export function PropertyStatus({ propertyData, isOwner, isUserAuth }: Props) {
  const status = propertyData?.status || 'Pendente'
  const config =
    statusConfig[status as keyof typeof statusConfig] || statusConfig.Pendente

  return (
    <div
      className={`w-full rounded-2xl border ${config.bgStatus} p-5 shadow-xs`}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
            Situação do imóvel
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="relative flex size-2.5">
              <span
                className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${config.dot}`}
              />
              <span
                className={`relative inline-flex size-2.5 rounded-full ${config.dot}`}
              />
            </span>
            <span className={`text-base font-bold ${config.text}`}>
              {status}
            </span>
          </div>
        </div>
        {(isOwner || isUserAuth) && (
          <div className="shrink-0">
            <EditPropertyStatus data={propertyData} />
          </div>
        )}
      </div>
    </div>
  )
}
