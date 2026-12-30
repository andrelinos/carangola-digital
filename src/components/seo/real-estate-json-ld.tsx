import type { PropertyProps } from '@/_types/property'
import { serializeJsonLd, toSafeHttpUrl } from '@/lib/json-ld'

const SITE_URL = 'https://carangoladigital.com.br'

export default function RealEstateListingJsonLd({
  data,
}: {
  data: PropertyProps
}) {
  const url = `${SITE_URL}/imoveis/${encodeURIComponent(data.slug)}`
  const image =
    toSafeHttpUrl(data.images?.[0]?.url) ||
    toSafeHttpUrl(data.thumbnail) ||
    `${SITE_URL}/images/og-image.png`

  const listing: Record<string, unknown> = {
    '@type': 'RealEstateListing',
    '@id': `${url}#listing`,
    name: data.title,
    url,
    image,
    address: {
      '@type': 'PostalAddress',
      ...(data.address ? { streetAddress: data.address } : {}),
      addressLocality: data.city || 'Carangola',
      addressRegion: data.state || 'MG',
      ...(data.cep ? { postalCode: data.cep } : {}),
      addressCountry: 'BR',
    },
  }

  if (data.description?.trim()) {
    listing.description = data.description.trim()
  }

  if (typeof data.price === 'number' && Number.isFinite(data.price) && data.price > 0) {
    listing.offers = {
      '@type': 'Offer',
      price: data.price,
      priceCurrency: 'BRL',
      availability: 'https://schema.org/InStock',
      category: data.listingType === 'Venda' ? 'For Sale' : 'For Rent',
    }
  }

  if (
    typeof data.characteristics?.bedrooms === 'number' &&
    data.characteristics.bedrooms > 0
  ) {
    listing.numberOfRooms = data.characteristics.bedrooms
  }

  if (
    typeof data.characteristics?.area === 'number' &&
    data.characteristics.area > 0
  ) {
    listing.floorSize = {
      '@type': 'QuantitativeValue',
      value: data.characteristics.area,
      unitCode: 'MTK',
    }
  }

  if (
    Number.isFinite(data.latitude) &&
    Number.isFinite(data.longitude) &&
    (data.latitude !== 0 || data.longitude !== 0)
  ) {
    listing.geo = {
      '@type': 'GeoCoordinates',
      latitude: data.latitude,
      longitude: data.longitude,
    }
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      listing,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Início',
            item: SITE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Imóveis',
            item: `${SITE_URL}/imoveis`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: data.title,
            item: url,
          },
        ],
      },
    ],
  }

  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: serialized with XSS-safe escaping
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
    />
  )
}
