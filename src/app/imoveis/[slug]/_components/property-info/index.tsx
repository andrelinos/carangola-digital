'use client'

import { Calendar } from 'lucide-react'
import type { PropertyProps } from '@/_types/property'
import { formatCep } from '../../../../../utils/format-cep'
import { EditPropertyInfo } from './edit-property-info'

interface Props {
  propertyData: PropertyProps
  isOwner: boolean
  isUserAuth: boolean
}

export function PropertyInfo({ propertyData, isOwner, isUserAuth }: Props) {
  const formattedCep = propertyData?.cep ? formatCep(propertyData.cep) : ''

  return (
    <div className="border-border bg-card w-full rounded-2xl border p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-card-foreground text-base font-bold tracking-tight">
          Informações principais
        </h2>
        {(isOwner || isUserAuth) && (
          <div className="shrink-0">
            <EditPropertyInfo data={propertyData} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-secondary/50 flex flex-col gap-0.5 rounded-xl p-3">
          <p className="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">
            Tipo
          </p>
          <p className="text-card-foreground truncate text-sm font-semibold">
            {propertyData?.type || 'Não informado'}
          </p>
        </div>
        <div className="bg-secondary/50 flex flex-col gap-0.5 rounded-xl p-3">
          <p className="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">
            Finalidade
          </p>
          <p className="text-card-foreground truncate text-sm font-semibold">
            {propertyData?.listingType || 'Não informado'}
          </p>
        </div>
        <div className="bg-secondary/50 flex flex-col gap-0.5 rounded-xl p-3">
          <p className="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">
            Ano
          </p>
          <p className="text-card-foreground truncate text-sm font-semibold">
            {propertyData?.yearBuilt || 'Não informado'}
          </p>
        </div>
        <div className="bg-secondary/50 flex flex-col gap-0.5 rounded-xl p-3">
          <p className="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">
            CEP
          </p>
          <p className="text-card-foreground truncate text-sm font-semibold">
            {formattedCep || 'Não informado'}
          </p>
        </div>
      </div>

      <div className="border-border/70 mt-4 flex items-center gap-2 border-t pt-3">
        <Calendar className="text-muted-foreground size-4" />
        <p className="text-muted-foreground text-xs">
          Cadastrado em{' '}
          <span className="text-foreground font-semibold">
            {new Date(propertyData?.createdAt).toLocaleDateString('pt-BR')}
          </span>
        </p>
      </div>
    </div>
  )
}
