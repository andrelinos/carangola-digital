import type { Metadata } from 'next'
import { getFeaturedProfiles } from '@/actions/business/get-featured-profiles'
// import { getLatestPublicProfiles } from '@/actions/business/get-latest-public-profiles'
import { getLatestPublicProperties } from '@/actions/properties/get-latest-public-properties'
import { WebsiteJsonLd } from '@/components/seo/website-json-ld'
import { trackServerEvent } from '@/lib/mixpanel'
import { BusinessCTA } from './_components/business-cta'
import { CommunityFeatures } from './_components/community-features'
import { HomeHero } from './_components/home-hero'
import { PopularCategories } from './_components/popular-categories'
import { PropertiesCTA } from './_components/properties-cta'
import { RecentListings } from './_components/recent-listings'
import { ServicesCTA } from './_components/services-cta'

export const metadata: Metadata = {
  title: {
    absolute:
      'Carangola Digital | Guia Comercial, Empresas e Imóveis em Carangola/MG',
  },
  description:
    'O portal oficial de Carangola/MG para encontrar serviços, lojas, profissionais e imóveis para aluguel e venda. Cadastre seu negócio gratuitamente no Carangola Digital!',
  alternates: {
    canonical: '/',
  },
}

export default async function Home() {
  trackServerEvent('page_view', {
    page: 'home_portal',
  })

  const [featuredProfiles, properties] = await Promise.all([
    getFeaturedProfiles(),
    getLatestPublicProperties(),
  ])

  return (
    <div className="bg-background min-h-screen w-full">
      <WebsiteJsonLd />
      <main>
        <HomeHero />

        <PopularCategories />

        <RecentListings
          profiles={featuredProfiles || []}
          properties={properties || []}
        />

        <ServicesCTA />

        <CommunityFeatures />

        <BusinessCTA />

        <PropertiesCTA />
      </main>
    </div>
  )
}
