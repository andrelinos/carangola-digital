import type { ServiceListing } from '@/_types/service-listing'
import { serializeJsonLd, toSafeHttpUrl } from '@/lib/json-ld'

const SITE_URL = 'https://carangoladigital.com.br'

export default function ServiceJsonLd({ data }: { data: ServiceListing }) {
  const url = `${SITE_URL}/servicos/${encodeURIComponent(data.slug)}`
  const image =
    toSafeHttpUrl(data.thumbnailUrl) ||
    toSafeHttpUrl(data.images?.[0]?.url) ||
    `${SITE_URL}/images/og-image.png`

  const service: Record<string, unknown> = {
    '@type': 'Service',
    '@id': `${url}#service`,
    name: data.title,
    url,
    image,
    serviceType: data.category,
    areaServed: {
      '@type': 'City',
      name: 'Carangola',
      containedInPlace: {
        '@type': 'State',
        name: 'Minas Gerais',
      },
    },
  }

  if (data.description?.trim()) {
    service.description = data.description.trim()
  }

  if (
    data.priceType !== 'on-request' &&
    typeof data.price === 'number' &&
    Number.isFinite(data.price) &&
    data.price > 0
  ) {
    service.offers = {
      '@type': 'Offer',
      price: (data.price / 100).toFixed(2),
      priceCurrency: 'BRL',
      availability: 'https://schema.org/InStock',
    }
  }

  if (
    typeof data.rating === 'number' &&
    data.rating > 0 &&
    typeof data.reviewCount === 'number' &&
    data.reviewCount > 0
  ) {
    service.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: data.rating,
      reviewCount: data.reviewCount,
    }
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      service,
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
            name: 'Serviços',
            item: `${SITE_URL}/servicos`,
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
