'use client'

import { TrendingUpIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { GoBackButton } from '@/components/ui/go-back-button'

interface contentProps {
  children: ReactNode
  totalVisits?: number
  canViewStats?: boolean
}

export function ContentProperty({
  children,
  totalVisits,
  canViewStats,
}: contentProps) {
  return (
    <main className="container mx-auto w-full px-4 pt-6 pb-10 sm:px-6 md:pt-8 lg:px-8">
      <div className="mb-4 flex items-center justify-between gap-4">
        <GoBackButton fallbackHref="/imoveis" />
        {canViewStats && (
          <div
            className="border-primary/20 bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
            title="Número de visitas"
          >
            <TrendingUpIcon className="size-4" />
            <span>{totalVisits ?? 0} visualizações</span>
          </div>
        )}
      </div>
      <div className="flex flex-col">{children}</div>
    </main>
  )
}
