import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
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
      title: 'Imóvel não encontrado',
      description:
        'Encontre os melhores imóveis em Carangola no portal Carangola Digital.',
      robots: { index: false, follow: false },
    }
  }

  const title = propertyData.title
  const fullTitle = `${propertyData.title} | Carangola Digital`
  const description =
    propertyData.description ||
    `Confira este imóvel em Carangola: ${propertyData.title}. Veja preços, fotos e detalhes no Carangola Digital.`
  const url = `https://carangoladigital.com.br/imoveis/${encodeURIComponent(slug)}`
  const imageUrl =
    propertyData?.images?.[0]?.url ||
    propertyData?.thumbnail ||
    'https://carangoladigital.com.br/images/og-image.png'

  return {
    title,
    description,
    keywords:
      propertyData.features?.join(', ') || propertyData.keywords?.join(', '),
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: 'Carangola Digital',
      locale: 'pt_BR',
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: propertyData.title,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [imageUrl],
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
    notFound()
  }

  const isOwner = propertyData?.ownerId === user?.id
  const isUserAuth = !!(
    user?.id && propertyData?.admins?.some(admin => admin.userId === user.id)
  )

  const isAdmin = await verifyAdmin()
  const canEdit = isOwner || isUserAuth || isAdmin
  const canViewStats = canEdit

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
        {canEdit && (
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
              isOwner={canEdit}
            />
            <div className="border-border bg-card w-full rounded-2xl border p-5 shadow-xs">
              <PropertyTitle
                propertyData={propertyData}
                isOwner={isOwner}
                isUserAuth={canEdit}
              />
              <div className="border-border mt-4 border-t pt-4">
                <PropertyPrice
                  propertyData={propertyData}
                  isOwner={isOwner}
                  isUserAuth={canEdit}
                />
              </div>
            </div>

            {/* Address */}
            <PropertyAddress
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={canEdit}
            />

            {/* Details */}
            <PropertyDetails
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={canEdit}
            />

            {/* Description */}
            <PropertyDescription
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={canEdit}
            />

            {/* Features */}
            <PropertyFeatures
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={canEdit}
            />
          </div>
          <div className="sticky top-24 flex flex-col gap-6">
            {/* Status */}
            <PropertyStatus
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={canEdit}
            />

            {/* Information  */}
            <PropertyInfo
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={canEdit}
            />

            {/* Action  */}
            <PropertyAction
              propertyData={propertyData}
              isOwner={isOwner}
              isUserAuth={canEdit}
            />
          </div>
        </div>

        {/* Bottom Static / Editable Map Section */}
        <PropertyLocationMap
          propertyData={propertyData}
          canEdit={canEdit}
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
