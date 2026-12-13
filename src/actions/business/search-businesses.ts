'use server'

import { getCachedBusinessSearchIndex } from '@/lib/business-search-cache'
import {
  type BusinessSearchCardData,
  filterAndRankBusinesses,
  type SearchBusinessesOptions,
} from '@/utils/business-search-engine'

export async function searchBusinesses(
  searchValue: string,
  options: Omit<SearchBusinessesOptions, 'query'> = {}
): Promise<BusinessSearchCardData[]> {
  try {
    const trimmedQuery = searchValue?.trim() ?? ''
    const hasCategory = Boolean(
      options.category && options.category !== 'Todos'
    )
    const hasDistance =
      typeof options.distanceKm === 'number' && options.distanceKm > 0

    if (trimmedQuery.length < 2 && !hasCategory && !hasDistance) {
      return []
    }

    const index = await getCachedBusinessSearchIndex()

    return filterAndRankBusinesses(index, {
      ...options,
      query: trimmedQuery,
    })
  } catch (error) {
    console.error('Error searching businesses:', error)
    throw new Error('Internal Server Error')
  }
}
