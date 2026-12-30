import type { Metadata } from 'next'
import { getServerSession } from 'next-auth/next'

import { getFeaturedProfiles } from '@/actions/business/get-featured-profiles'
import { getPaginatedProfiles } from '@/actions/business/get-paginated-profiles'
import { searchBusinesses } from '@/actions/business/search-businesses'
import { ClientFeaturedGrid } from '@/components/business/client-featured-grid'
import { ClientHero } from '@/components/business/client-hero'
import { RegistrationCTA } from '@/components/business/registration-cta'
import { authOptions } from '@/lib/auth'
import { trackServerEvent } from '@/lib/mixpanel'
import { BusinessSearchClient } from './_components/business-search-client'

export const metadata: Metadata = {
  title: 'Empresas e Comércio em Carangola/MG',
  description:
    'Encontre lojas, restaurantes, clínicas, oficinas e comércios locais em Carangola/MG com telefones, WhatsApp, endereços e horários de funcionamento.',
  keywords: [
    'Empresas em Carangola',
    'Comércio Local Carangola',
    'Guia Comercial Carangola',
    'Lojas em Carangola MG',
    'Diretório de Empresas Carangola',
  ],

  openGraph: {
    title: 'Empresas e Comércio em Carangola/MG | Carangola Digital',
    description:
      'Encontre lojas, serviços e empresas locais em Carangola/MG com contatos e horários.',
    url: '/business',
    siteName: 'Carangola Digital',
    images: [
      {
        url: '/images/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Empresas e Comércio em Carangola/MG - Carangola Digital',
      },
    ],
    locale: 'pt_BR',
    type: 'website',
  },

  twitter: {
    card: 'summary_large_image',
    title: 'Empresas e Comércio em Carangola/MG | Carangola Digital',
    description:
      'Encontre lojas, serviços e empresas locais em Carangola/MG com contatos e horários.',
    images: ['/images/og-image.png'],
  },

  alternates: {
    canonical: '/business',
  },
}

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function BusinessLandingPage(props: PageProps) {
  const searchParams = await props.searchParams

  const category = (searchParams.cat as string) || 'Todos'
  const searchTerm = (searchParams.q as string) || ''
  const distance = (searchParams.dist as string) || 'any'

  const parsedDistance = distance !== 'any' ? Number(distance) : null
  const distanceKm =
    parsedDistance !== null &&
    Number.isFinite(parsedDistance) &&
    parsedDistance > 0
      ? parsedDistance
      : null

  const isSearchActive = searchTerm.trim().length >= 2 || distanceKm !== null
  const shouldLoadFeatured = category === 'Todos' && !isSearchActive

  trackServerEvent('page_view', {
    page: 'business_home',
  })

  const [session, featuredProfiles, initialProfiles] = await Promise.all([
    getServerSession(authOptions),
    shouldLoadFeatured ? getFeaturedProfiles() : Promise.resolve([]),
    isSearchActive
      ? searchBusinesses(searchTerm, { category, distanceKm }).then(
          profiles => ({
            profiles,
            lastDocId: null,
            hasMore: false,
          })
        )
      : getPaginatedProfiles(category === 'Todos' ? null : category, null, 25),
  ])

  return (
    <div className="bg-background flex min-h-screen flex-col">
      {/* Hero Section */}
      <ClientHero />

      {/* Featured Companies Grid */}
      {featuredProfiles &&
        featuredProfiles.length > 0 &&
        category === 'Todos' &&
        !searchTerm && (
          <section className="border-border/60 bg-secondary/40 relative overflow-hidden border-y py-8">
            <div className="absolute inset-0 bg-[url('/images/grid.svg')] [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] bg-center opacity-20 dark:bg-[url('/images/grid-dark.svg')]" />
            <div className="relative container mx-auto">
              <div className="mb-5 flex flex-col items-center justify-between gap-2 px-4 md:flex-row md:items-end">
                <div className="text-center md:text-left">
                  <h2 className="text-xl font-bold tracking-tight lg:text-2xl">
                    Empresas em Destaque
                  </h2>
                  <p className="text-muted-foreground mt-1 text-sm">
                    Nossa curadoria com os melhores negócios da cidade.
                  </p>
                </div>
              </div>

              <ClientFeaturedGrid profiles={featuredProfiles} />
            </div>
          </section>
        )}

      {/* Search and Explore Section */}
      <section className="container mx-auto px-4" id="resultados">
        <BusinessSearchClient
          initialProfiles={initialProfiles}
          initialCategory={category}
          initialSearchTerm={searchTerm}
          initialDistance={distance}
        />
      </section>

      {/* Call to Action Section */}
      <RegistrationCTA hasSession={!!session} />
    </div>
  )
}
