import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { getServerSession } from 'next-auth/next'

import { getLatestPublicProperties } from '@/actions/properties/get-latest-public-properties'
import { getPaginatedProperties } from '@/actions/properties/get-paginated-properties'
import { PropertiesCTA } from '@/app/_components/properties-cta'
import { authOptions } from '@/lib/auth'
import { trackServerEvent } from '@/lib/mixpanel'
import { formatPrice } from '@/utils/format-price'
import { ClientHero } from './_components/client-hero'
import { PropertiesSearchClient } from './_components/properties-search-client'

export const metadata: Metadata = {
  metadataBase: new URL('https://carangoladigital.com.br'),

  title: 'Carangola Digital | Guia Comercial e Imóveis',
  description:
    'Encontre lojas, serviços, imóveis para aluguel e venda em Carangola. O Carangola Digital é o guia comercial completo da cidade. Cadastre seu negócio!',
  keywords: [
    'Carangola',
    'Carangola Digital',
    'Guia Comercial',
    'Negócios Locais',
    'Imóveis',
    'Lojas',
    'Serviços',
    'Empresas',
    'Aluguel de Imóveis',
    'Venda de Imóveis',
    'Comércio Local',
    'Diretório de Empresas',
  ],

  openGraph: {
    title: 'Carangola Digital | Guia Comercial e Imóveis',
    description: 'Encontre lojas, serviços e imóveis em Carangola.',
    url: 'https://carangoladigital.com.br/',
    siteName: 'Carangola Digital',
    images: [
      {
        url: 'https://carangoladigital.com.br/images/og-image.png',
        width: 1200,
        height: 630,
      },
    ],
    locale: 'pt-BR',
    type: 'website',
  },

  alternates: {
    canonical: '/',
  },
}

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function PropertiesPage(props: PageProps) {
  const searchParams = await props.searchParams
  const session = await getServerSession(authOptions)

  const category = (searchParams.cat as string) || 'Todos'
  const listingType = (searchParams.listingType as string) || 'Todos'
  const searchTerm = (searchParams.q as string) || ''

  trackServerEvent('page_view', {
    page: 'properties',
  })

  const latestPublicProperties = await getLatestPublicProperties()

  // Unified Hydration: If searchTerm is present, search text. Else, fetch paginated.
  let initialProperties: any

  if (searchTerm && searchTerm.trim().length >= 3) {
    const { searchProperties } = await import(
      '@/actions/properties/search-properties'
    )
    const searchResults = await searchProperties(searchTerm)

    // Local filter by category and listingType if needed
    let filteredResults = searchResults

    if (category !== 'Todos') {
      filteredResults = filteredResults.filter(p => p.type === category)
    }

    if (listingType !== 'Todos') {
      filteredResults = filteredResults.filter(
        p => p.listingType === listingType
      )
    }

    initialProperties = {
      properties: filteredResults,
      lastDocId: null,
      hasMore: false,
    }
  } else {
    initialProperties = await getPaginatedProperties(
      category === 'Todos' ? null : category,
      null,
      12
    )
  }

  return (
    <div className="bg-background flex min-h-screen flex-col">
      {/* Hero Section */}
      <ClientHero />

      {/* Latest Properties Grid (Only show if no filters) */}
      {latestPublicProperties &&
        latestPublicProperties.length > 0 &&
        category === 'Todos' &&
        listingType === 'Todos' &&
        !searchTerm && (
          <section className="container mx-auto px-4 py-8">
            <div className="mb-5 flex flex-col items-center justify-between gap-2 md:flex-row md:items-end">
              <div className="text-center md:text-left">
                <h2 className="text-xl font-bold tracking-tight lg:text-2xl">
                  Últimos imóveis adicionados
                </h2>
                <p className="text-muted-foreground mt-1 text-sm">
                  As melhores opções de casas, apartamentos e lotes para você.
                </p>
              </div>
              <div className="bg-primary/20 h-1 w-20 rounded-full md:hidden" />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {latestPublicProperties.map(property => (
                <div key={property.id} className="flex justify-center">
                  <Link
                    href={`/imoveis/${property.slug}`}
                    className="group border-border bg-card text-card-foreground hover:border-primary/50 flex h-[310px] w-full flex-col overflow-hidden rounded-xl border font-medium shadow-sm transition-all duration-300 ease-in-out hover:shadow-lg"
                  >
                    <div className="relative h-40 w-full shrink-0">
                      {property?.thumbnail ? (
                        <Image
                          fill
                          className="object-cover"
                          src={property?.thumbnail || '/default-image.webp'}
                          alt={property.title}
                          priority
                        />
                      ) : (
                        <div className="bg-muted flex h-full w-full items-center justify-center">
                          <span className="text-muted-foreground">
                            Sem imagem
                          </span>
                        </div>
                      )}
                      {property.isPublished && (
                        <div className="absolute top-3 left-3 rounded bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">
                          Disponível
                        </div>
                      )}
                      <div className="bg-background/90 text-foreground absolute top-3 right-3 rounded px-2 py-0.5 text-xs font-bold shadow-sm backdrop-blur-xs">
                        {property.listingType}
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <h3 className="text-foreground group-hover:text-primary line-clamp-2 text-base leading-tight font-bold transition-colors">
                          {property.title}
                        </h3>
                        <p className="text-muted-foreground mt-1 line-clamp-1 text-xs">
                          {[
                            property.neighborhood,
                            property.city || 'Carangola/MG',
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-primary text-lg font-black">
                          {formatPrice(property.price, {
                            defaultOnInvalid: 'Consultar',
                          })}
                        </span>
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

      {/* Search and Explore Section */}
      <section className="container mx-auto px-4" id="explorar">
        <PropertiesSearchClient
          initialProperties={initialProperties}
          initialCategory={category}
          initialListingType={listingType}
          initialSearchTerm={searchTerm}
        />
      </section>

      {/* Call to Action Section */}
      <PropertiesCTA />
    </div>
  )
}
