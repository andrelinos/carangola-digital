'use server'

import type { ProfileDataProps } from '@/_types/profile-data'
import { getCachedBusinessSearchIndex } from '@/lib/business-search-cache'
import {
  normalizeSearchText,
  toPublicCardData,
} from '@/utils/business-search-engine'

export type PublicProfileCardData = {
  id: string
  name: string
  slug: string
  logoImageUrl: string | null
  category: string | null
  openingHours: ProfileDataProps['openingHours']
  holidayExceptions: ProfileDataProps['holidayExceptions']
  isPremium?: boolean
  isVerified?: boolean
  businessAddresses?: ProfileDataProps['businessAddresses']
  reviewCount: number
  rating?: number
}

export interface PaginatedResult {
  profiles: PublicProfileCardData[]
  lastDocId: string | null
  hasMore: boolean
  totalCount?: number
  reachedLimit?: boolean
}

const DEFAULT_PAGE_SIZE = 25
const MAX_PAGINATED_PROFILES = 100

export async function getPaginatedProfiles(
  category: string | null = null,
  lastDocId: string | null = null,
  limitNum: number = DEFAULT_PAGE_SIZE
): Promise<PaginatedResult> {
  try {
    const allPublished = await getCachedBusinessSearchIndex()

    const normalizedCategory =
      category && category !== 'Todos' ? normalizeSearchText(category) : null

    const filtered = normalizedCategory
      ? allPublished.filter(entry =>
          entry.categories.some(
            cat => normalizeSearchText(cat) === normalizedCategory
          )
        )
      : allPublished

    const sorted = [...filtered].sort((a, b) => {
      if (Boolean(b.isTopCompanies) !== Boolean(a.isTopCompanies)) {
        return b.isTopCompanies ? 1 : -1
      }
      if (Boolean(b.isPremium) !== Boolean(a.isPremium)) {
        return b.isPremium ? 1 : -1
      }
      return b.createdAt - a.createdAt
    })

    const effectiveCap = Math.min(sorted.length, MAX_PAGINATED_PROFILES)

    let startIndex = 0
    if (lastDocId) {
      const lastIndex = sorted.findIndex(entry => entry.id === lastDocId)
      if (lastIndex === -1) {
        return {
          profiles: [],
          lastDocId: null,
          hasMore: false,
          totalCount: sorted.length,
          reachedLimit: sorted.length > MAX_PAGINATED_PROFILES,
        }
      }
      startIndex = lastIndex + 1
    }

    if (startIndex >= effectiveCap) {
      return {
        profiles: [],
        lastDocId: null,
        hasMore: false,
        totalCount: sorted.length,
        reachedLimit: sorted.length > MAX_PAGINATED_PROFILES,
      }
    }

    const endIndex = Math.min(startIndex + limitNum, effectiveCap)
    const slice = sorted.slice(startIndex, endIndex)
    const profiles = slice.map(toPublicCardData)
    const lastVisible = slice[slice.length - 1]

    return {
      profiles,
      lastDocId: lastVisible ? lastVisible.id : null,
      hasMore: endIndex < effectiveCap,
      totalCount: sorted.length,
      reachedLimit:
        endIndex >= effectiveCap && sorted.length > MAX_PAGINATED_PROFILES,
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido'
    console.error('FIREBASE_QUERY_ERROR:', message)
    throw new Error(`Erro ao carregar empresas: ${message}`)
  }
}
