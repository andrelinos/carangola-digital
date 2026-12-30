import { Briefcase, Search } from 'lucide-react'
import type { Metadata } from 'next'
import { getPaginatedServices } from '@/actions/services/get-paginated-services'
import { searchServices } from '@/actions/services/search-services'
import { ServicesSearchClient } from './_components/services-search-client'

export const metadata: Metadata = {
  title: 'Serviços em Carangola/MG',
  description:
    'Encontre prestadores de serviços em Carangola/MG: diaristas, pedreiros, eletricistas, pintores, aulas particulares e muito mais. Contrate diretamente pelo WhatsApp.',
  openGraph: {
    title: 'Serviços em Carangola/MG | Carangola Digital',
    description:
      'Encontre prestadores de serviços locais em Carangola/MG e contrate diretamente pelo WhatsApp.',
    url: '/servicos',
    siteName: 'Carangola Digital',
    locale: 'pt_BR',
    type: 'website',
    images: [
      {
        url: '/images/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Serviços em Carangola/MG - Carangola Digital',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Serviços em Carangola/MG | Carangola Digital',
    description:
      'Encontre prestadores de serviços locais em Carangola/MG e contrate diretamente pelo WhatsApp.',
    images: ['/images/og-image.png'],
  },
  alternates: {
    canonical: '/servicos',
  },
}

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function ServicosPage(props: PageProps) {
  const searchParams = await props.searchParams
  const category = (searchParams.cat as string) || 'Todos'
  const searchTerm = (searchParams.q as string) || ''

  let initialResult: {
    services: Awaited<ReturnType<typeof getPaginatedServices>>['services']
    lastDocId: string | null
    hasMore: boolean
  }

  if (searchTerm && searchTerm.trim().length >= 3) {
    const searchResults = await searchServices(searchTerm)
    const filtered =
      category !== 'Todos'
        ? searchResults.filter(s => s.category === category)
        : searchResults

    initialResult = { services: filtered, lastDocId: null, hasMore: false }
  } else {
    initialResult = await getPaginatedServices(
      category === 'Todos' ? null : category,
      null,
      12
    )
  }

  return (
    <div className="bg-background flex min-h-screen flex-col">
      {/* Hero */}
      <section className="from-primary/10 via-background to-background bg-gradient-to-br pt-20 pb-6">
        <div className="container mx-auto px-4 text-center">
          <div className="bg-primary/10 text-primary mb-2.5 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold">
            <Briefcase className="size-3.5" />
            Marketplace de Serviços
          </div>
          <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
            Encontre prestadores{' '}
            <span className="text-primary">em Carangola</span>
          </h1>
          <p className="text-muted-foreground mx-auto mt-2 max-w-xl text-sm md:text-base">
            Conecte-se diretamente com profissionais locais. Diaristas,
            eletricistas, pintores, professores e muito mais.
          </p>
        </div>
      </section>

      {/* Search + filters + grid */}
      <section className="container mx-auto flex-1 px-4 py-5" id="resultados">
        <ServicesSearchClient
          initialResult={initialResult}
          initialCategory={category}
          initialSearchTerm={searchTerm}
        />
      </section>
    </div>
  )
}
