import 'server-only'

import { revalidateTag, unstable_cache } from 'next/cache'
import type { ProfileDataProps } from '@/_types/profile-data'
import { db, getDownloadURLFromPath } from '@/lib/firebase'
import {
  type BusinessSearchIndexEntry,
  normalizeSearchText,
  splitSearchWords,
} from '@/utils/business-search-engine'

export const BUSINESS_SEARCH_CACHE_TAG = 'businesses-search'

const SEARCH_INDEX_FIELDS = [
  'name',
  'slug',
  'logoImageUrl',
  'coverImageUrl',
  'logoImagePath',
  'coverImagePath',
  'imagePath',
  'categories',
  'category',
  'businessDescription',
  'openingHours',
  'holidayExceptions',
  'isPremium',
  'isVerified',
  'isTopCompanies',
  'businessAddresses',
  'reviewCount',
  'rating',
  'createdAt',
] as const

async function resolveProfileLogoUrl(
  data: FirebaseFirestore.DocumentData
): Promise<string | null> {
  if (typeof data.logoImageUrl === 'string' && data.logoImageUrl.length > 0) {
    return data.logoImageUrl
  }
  if (typeof data.coverImageUrl === 'string' && data.coverImageUrl.length > 0) {
    return data.coverImageUrl
  }

  const imagePath =
    data.logoImagePath || data.coverImagePath || data.imagePath || null
  if (!imagePath || typeof imagePath !== 'string') return null

  try {
    return (await getDownloadURLFromPath(imagePath)) ?? null
  } catch {
    return null
  }
}

async function fetchPublishedBusinessIndex(): Promise<
  BusinessSearchIndexEntry[]
> {
  const snapshot = await db
    .collection('profiles')
    .where('isPublished', '==', true)
    .select(...SEARCH_INDEX_FIELDS)
    .get()

  if (snapshot.empty) return []

  return Promise.all(
    snapshot.docs.map(async doc => {
      const data = doc.data()
      const name = typeof data.name === 'string' ? data.name : ''
      const categories: string[] =
        Array.isArray(data.categories) && data.categories.length > 0
          ? data.categories.filter(
              (c): c is string => typeof c === 'string' && c.trim().length > 0
            )
          : typeof data.category === 'string' && data.category.trim().length > 0
            ? [data.category]
            : ['Outros']

      const businessAddresses = Array.isArray(data.businessAddresses)
        ? (data.businessAddresses as ProfileDataProps['businessAddresses'])
        : []

      const neighborhoods = businessAddresses
        .map(addr => addr?.neighborhood || '')
        .filter(Boolean)
        .join(' ')

      const nameNormalized = normalizeSearchText(name)
      const categoriesNormalized = normalizeSearchText(categories.join(' '))
      const descriptionNormalized = normalizeSearchText(
        typeof data.businessDescription === 'string'
          ? data.businessDescription
          : ''
      )
      const neighborhoodNormalized = normalizeSearchText(neighborhoods)
      const logoImageUrl = await resolveProfileLogoUrl(data)

      return {
        id: doc.id,
        name: name || 'Nome não informado',
        slug: typeof data.slug === 'string' && data.slug ? data.slug : doc.id,
        logoImageUrl,
        category: categories[0] ?? 'Outros',
        categories,
        openingHours: (data.openingHours ||
          {}) as ProfileDataProps['openingHours'],
        holidayExceptions: Array.isArray(data.holidayExceptions)
          ? (data.holidayExceptions as ProfileDataProps['holidayExceptions'])
          : [],
        isPremium: Boolean(data.isPremium),
        isVerified: Boolean(data.isVerified),
        isTopCompanies: Boolean(data.isTopCompanies),
        businessAddresses,
        reviewCount:
          typeof data.reviewCount === 'number' ? data.reviewCount : 0,
        rating: typeof data.rating === 'number' ? data.rating : 0,
        createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
        nameNormalized,
        nameWords: splitSearchWords(nameNormalized),
        categoriesNormalized,
        categoriesWords: splitSearchWords(categoriesNormalized),
        descriptionNormalized,
        neighborhoodNormalized,
      }
    })
  )
}

export const getCachedBusinessSearchIndex = unstable_cache(
  async () => fetchPublishedBusinessIndex(),
  ['businesses-search-index-v1'],
  {
    revalidate: 300,
    tags: [BUSINESS_SEARCH_CACHE_TAG],
  }
)

export function invalidateBusinessSearchCache(): void {
  revalidateTag(BUSINESS_SEARCH_CACHE_TAG, 'max')
}
