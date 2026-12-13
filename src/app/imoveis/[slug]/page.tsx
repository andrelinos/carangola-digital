import type { Metadata } from 'next'
import Link from 'next/link'
import { getServerSession } from 'next-auth/next'
import { increasePropertyVisits } from '@/actions/properties/increase-property-visits'
import { getPropertyData } from '@/app/server/get-property-data'
import { verifyAdmin } from '@/app/server/verify-admin.server'
import RealEstateListingJsonLd from '@/components/seo/real-estate-json-ld'
import { authOptions } from '@/lib/auth'
import {
  PropertyAction,
  PropertyAddress,
  PropertyDetails,
  PropertyFeatures,
  PropertyInfo,
  PropertyPrice,
  PropertyStatus,
  PropertyTitle,
} from './_components'
import { PropertyDescription } from './_components/property-description'
import { PropertyImageGallery } from './_components/property-image-gallery'
import { PropertyLocationMap } from './_components/property-location-map'
import { PropertyOwnerBar } from './_components/property-owner-bar'
import { ContentProperty } from './content'

interface Props {
  params: Promise<{
    slug: string
  }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const propertyData = await getPropertyData(slug)

  if (!propertyData) {
    return {
      title: 'Carangola Digital | Imóvel não encontrado',
      description:
        'Encontre os melhores imóveis em Carangola no portal Carangola Digital.',
    }
  }

  const title = `${propertyData.title} | Carangola Digital`
  const description =
    propertyData.description ||
    `Confira este imóvel em Carangola: ${propertyData.title}. Veja preços, fotos e detalhes no Carangola Digital.`
  const url = `https://carangoladigital.com.br/imoveis/${slug}`

  return {
    title,
    description,
    keywords:
      propertyData.features?.join(', ') || propertyData.keywords?.join(', '),
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      images: [
        {
          url:
            propertyData?.images?.[0]?.url ||
            'https://carangoladigital.com.br/images/og-image.png',
          width: 1200,
          height: 630,
          alt: propertyData.title,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [propertyData?.images?.[0]?.url || ''],
    },
  }
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const session = await getServerSession(authOptions)
  const user = session?.user

  const { slug } = await params

  const propertyData = await getPropertyData(slug)

  if (!propertyData) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4">
        <h1 className="text-2xl font-bold">Imóvel não encontrado</h1>
        <Link href="/imoveis" className="text-accent-purple">
          Voltar para a página inicial
        </Link>
      </div>
    )
  }

  const isOwner = propertyData?.ownerId === user?.id
  const isUserAuth = !!(
    user?.id && propertyData?.admins?.some(admin => admin.userId === user.id)
  )

  const isAdmin = await verifyAdmin()
  const canViewStats = isOwner || isAdmin || isUserAuth

  if (!isOwner) {
    await increasePropertyVisits({
      docPath: propertyData.docPath,
    })
  }

  return (
    <>
      <RealEstateListingJsonLd data={propertyData} />
      <ContentProperty
        totalVisits={propertyData?.totalVisits}
        canViewStats={canViewStats}
      >
        {(isOwner || isUserAuth) && (
          <PropertyOwnerBar
            propertyId={propertyData.id}
            initialIsFeatured={Boolean(propertyData.isFeatured)}
            initialIsBeaconActive={Boolean(propertyData.isBeaconActive)}
            hasLocation={Boolean(
              propertyData.latitude && propertyData.longitude
            )}
          />
        )}
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="relative space-y-5 lg:col-span-2">
            <PropertyImageGallery
              propertyData={propertyData}
              title={propertyData?.title}
              propertyId={propertyData?.id}
              isOwner={isOwner || isUserAuth}
            />
            <div className="border-border bg-card w-full rounded-2xl border p-5 shadow-xs">
              <PropertyTitle
                propertyData={propertyData}
                isOwner={isOwner}
                isUserAuth={isUserAuth}
              />
              <div className="border-border mt-4 border-t pt-4">
                <PropertyPrice
                  propertyData={propertyData}
                  isOwner={isOwner}
                  isUserAuth={isUserAuth}
                />
              </div>
            </div>

            {/* Address */}
            <PropertyAddress
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={isUserAuth}
            />

            {/* Details */}
            <PropertyDetails
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={isUserAuth}
            />

            {/* Description */}
            <PropertyDescription
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={isUserAuth}
            />

            {/* Features */}
            <PropertyFeatures
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={isUserAuth}
            />
          </div>
          <div className="sticky top-24 flex flex-col gap-6">
            {/* Status */}
            <PropertyStatus
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={isUserAuth}
            />

            {/* Information  */}
            <PropertyInfo
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={isUserAuth}
            />

            {/* Action  */}
            <PropertyAction
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={isUserAuth}
            />
          </div>
        </div>

        {/* Bottom Static / Editable Map Section */}
        <PropertyLocationMap
          propertyData={propertyData}
          canEdit={isOwner || isUserAuth}
        />
      </ContentProperty>
      {/* <PropertyDetailComponentPage
        propertyData={propertyData}
        profileData={null}
        profileId={'profileId'}
        propertyId={slug}
        isOwner={isOwner}
        isUserAuth={isUserAuth}
      /> */}
    </>
  )
}
