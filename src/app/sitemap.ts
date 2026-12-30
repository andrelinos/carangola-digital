import type { MetadataRoute } from 'next'

import { forbiddenPaths } from '@/configs/forbidden-paths'
import { forbiddenProfiles } from '@/configs/forbidden-profiles'
import { forbiddenProperties } from '@/configs/forbidden-properties'
import { pathsSitemap } from '@/configs/paths-to-sitemap'
import { db } from '@/lib/firebase'
import { getAllProfileData } from './server/get-all-profile-data'
import { getAllPropertiesData } from './server/get-all-properties-data'

export const dynamic = 'force-dynamic'

const SITE_URL = 'https://carangoladigital.com.br'

const HIGH_PRIORITY_PATHS = new Set(['', '/business', '/imoveis', '/servicos'])

function toSafeDate(value: unknown, fallback: Date): Date {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return new Date(value)
  }

  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: unknown }).toDate === 'function'
  ) {
    const parsed = (value as { toDate: () => Date }).toDate()
    if (parsed instanceof Date && !Number.isNaN(parsed.getTime())) {
      return parsed
    }
  }

  return fallback
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const [profiles, properties, servicesSnap] = await Promise.all([
    getAllProfileData(),
    getAllPropertiesData(),
    db
      .collection('service-listings')
      .where('isActive', '==', true)
      .select('slug', 'updatedAt', 'createdAt')
      .get(),
  ])

  const allowedProfiles =
    profiles?.filter(
      profile =>
        Boolean(profile.slug) && !forbiddenProfiles.includes(profile.slug)
    ) ?? []

  const dynamicProfilesEntries: MetadataRoute.Sitemap = allowedProfiles.map(
    profile => ({
      url: `${SITE_URL}/business/${encodeURIComponent(profile.slug)}`,
      lastModified: toSafeDate(profile.updatedAt ?? profile.createdAt, now),
      changeFrequency: 'weekly',
      priority: 0.8,
    })
  )

  const allowedProperties =
    properties?.filter(
      property =>
        Boolean(property.slug) && !forbiddenProperties.includes(property.slug)
    ) ?? []

  const dynamicPropertiesEntries: MetadataRoute.Sitemap = allowedProperties.map(
    property => ({
      url: `${SITE_URL}/imoveis/${encodeURIComponent(property.slug)}`,
      lastModified: toSafeDate(property.updatedAt ?? property.createdAt, now),
      changeFrequency: 'weekly',
      priority: 0.8,
    })
  )

  const dynamicServicesEntries: MetadataRoute.Sitemap = servicesSnap.docs
    .map(doc => {
      const data = doc.data() as {
        slug?: string
        updatedAt?: unknown
        createdAt?: unknown
      }

      if (!data.slug) return null

      return {
        url: `${SITE_URL}/servicos/${encodeURIComponent(data.slug)}`,
        lastModified: toSafeDate(data.updatedAt ?? data.createdAt, now),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)

  const allowedPaths = pathsSitemap.filter(
    path => !forbiddenPaths.includes(path)
  )

  const staticEntries: MetadataRoute.Sitemap = allowedPaths.map(path => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: HIGH_PRIORITY_PATHS.has(path) ? 'daily' : 'monthly',
    priority: path === '' ? 1 : HIGH_PRIORITY_PATHS.has(path) ? 0.9 : 0.6,
  }))

  return [
    ...staticEntries,
    ...dynamicProfilesEntries,
    ...dynamicPropertiesEntries,
    ...dynamicServicesEntries,
  ]
}
