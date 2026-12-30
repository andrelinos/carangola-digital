import type { ProfileDataProps, Schedule } from '@/_types/profile-data'
import { serializeJsonLd, toSafeHttpUrl } from '@/lib/json-ld'

const SITE_URL = 'https://carangoladigital.com.br'

const DAY_MAP: Record<string, string> = {
  Monday: 'Monday',
  Tuesday: 'Tuesday',
  Wednesday: 'Wednesday',
  Thursday: 'Thursday',
  Friday: 'Friday',
  Saturday: 'Saturday',
  Sunday: 'Sunday',
}

function formatOpeningHours(schedule: Schedule | undefined | null) {
  if (!schedule) return []

  const groups: Record<
    string,
    { days: string[]; opens: string; closes: string }
  > = {}

  for (const [dayKey, details] of Object.entries(schedule)) {
    const dayName = DAY_MAP[dayKey]
    if (!dayName || !details || details.closed) continue

    const firstInterval = details.intervals?.[0]
    if (!firstInterval?.opening || !firstInterval?.closing) continue

    const timeKey = `${firstInterval.opening}-${firstInterval.closing}`

    if (!groups[timeKey]) {
      groups[timeKey] = {
        days: [],
        opens: firstInterval.opening,
        closes: firstInterval.closing,
      }
    }
    groups[timeKey].days.push(dayName)
  }

  return Object.values(groups).map(group => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: group.days,
    opens: group.opens,
    closes: group.closes,
  }))
}

export default function LocalBusinessJsonLd({
  data,
}: {
  data: ProfileDataProps
}) {
  const url = `${SITE_URL}/business/${encodeURIComponent(data.slug)}`
  const image =
    toSafeHttpUrl(data.coverImageUrl) ||
    toSafeHttpUrl(data.logoImageUrl) ||
    `${SITE_URL}/images/og-image.png`

  // Exclude email from sameAs to avoid exposing private addresses and invalid URLs.
  const sameAs = data.socialMedias
    ? Object.entries(data.socialMedias)
        .filter(([key]) => key !== 'email')
        .map(([, value]) => toSafeHttpUrl(value))
        .filter((link): link is string => Boolean(link))
    : []

  const firstAddress = data.businessAddresses?.[0]
  const openingHours = formatOpeningHours(data.openingHours)
  const telephone = data.businessPhones?.[0]?.phone?.trim()

  const localBusiness: Record<string, unknown> = {
    '@type': 'LocalBusiness',
    '@id': `${url}#business`,
    name: data.name,
    url,
    image,
    address: {
      '@type': 'PostalAddress',
      ...(firstAddress?.address ? { streetAddress: firstAddress.address } : {}),
      addressLocality: 'Carangola',
      addressRegion: 'MG',
      ...(firstAddress?.cep ? { postalCode: firstAddress.cep } : {}),
      addressCountry: 'BR',
    },
  }

  if (data.businessDescription?.trim()) {
    localBusiness.description = data.businessDescription.trim()
  }

  if (telephone) {
    localBusiness.telephone = telephone
  }

  if (
    firstAddress &&
    Number.isFinite(firstAddress.latitude) &&
    Number.isFinite(firstAddress.longitude) &&
    (firstAddress.latitude !== 0 || firstAddress.longitude !== 0)
  ) {
    localBusiness.geo = {
      '@type': 'GeoCoordinates',
      latitude: firstAddress.latitude,
      longitude: firstAddress.longitude,
    }
  }

  if (openingHours.length > 0) {
    localBusiness.openingHoursSpecification = openingHours
  }

  if (sameAs.length > 0) {
    localBusiness.sameAs = sameAs
  }

  if (
    typeof data.rating === 'number' &&
    data.rating > 0 &&
    typeof data.reviewCount === 'number' &&
    data.reviewCount > 0
  ) {
    localBusiness.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: data.rating,
      reviewCount: data.reviewCount,
    }
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      localBusiness,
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
            name: 'Empresas',
            item: `${SITE_URL}/business`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: data.name,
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
