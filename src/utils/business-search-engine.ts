import { distanceBetween } from 'geofire-common'
import type { ProfileDataProps } from '@/_types/profile-data'
import { defaultCoordinates } from '@/configs/address/default-coordinates'

const STOP_WORDS = new Set([
  'a',
  'as',
  'com',
  'da',
  'das',
  'de',
  'do',
  'dos',
  'e',
  'em',
  'na',
  'nas',
  'no',
  'nos',
  'o',
  'os',
  'ou',
  'para',
  'por',
  'um',
  'uma',
])

export interface BusinessSearchCardData {
  id: string
  name: string
  slug: string
  logoImageUrl: string | null
  category: string | null
  categories: string[]
  openingHours: ProfileDataProps['openingHours']
  holidayExceptions: ProfileDataProps['holidayExceptions']
  isPremium?: boolean
  isVerified?: boolean
  isTopCompanies?: boolean
  businessAddresses?: ProfileDataProps['businessAddresses']
  reviewCount: number
  rating?: number
}

export interface BusinessSearchIndexEntry extends BusinessSearchCardData {
  createdAt: number
  nameNormalized: string
  nameWords: string[]
  categoriesNormalized: string
  categoriesWords: string[]
  descriptionNormalized: string
  neighborhoodNormalized: string
}

export interface SearchBusinessesOptions {
  query?: string
  category?: string | null
  distanceKm?: number | null
  origin?: { latitude: number; longitude: number }
  limit?: number
}

export function normalizeSearchText(text: string | null | undefined): string {
  if (!text) return ''

  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function splitSearchWords(normalizedText: string): string[] {
  if (!normalizedText) return []
  return normalizedText.split(' ').filter(Boolean)
}

export function tokenizeSearchQuery(rawQuery: string): string[] {
  const normalized = normalizeSearchText(rawQuery)
  if (!normalized) return []

  const allTokens = splitSearchWords(normalized).filter(
    token => token.length >= 2
  )
  if (allTokens.length <= 1) return allTokens

  const meaningful = allTokens.filter(token => !STOP_WORDS.has(token))
  return meaningful.length > 0 ? meaningful : allTokens
}

/**
 * Checks whether two strings are within edit distance 1 (insertion, deletion,
 * substitution, or adjacent transposition). Used for lightweight typo tolerance.
 */
export function isWithinEditDistanceOne(a: string, b: string): boolean {
  const lenDiff = Math.abs(a.length - b.length)
  if (lenDiff > 1) return false
  if (a === b) return true

  if (a.length === b.length) {
    let mismatches = 0
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        // Check adjacent transposition (e.g. "pizaz" vs "pizza")
        if (
          mismatches === 0 &&
          i + 1 < a.length &&
          a[i] === b[i + 1] &&
          a[i + 1] === b[i]
        ) {
          mismatches++
          i++
          continue
        }
        mismatches++
        if (mismatches > 1) return false
      }
    }
    return mismatches === 1
  }

  const shorter = a.length < b.length ? a : b
  const longer = a.length < b.length ? b : a
  let i = 0
  let j = 0
  let skipped = false

  while (i < shorter.length && j < longer.length) {
    if (shorter[i] === longer[j]) {
      i++
      j++
    } else {
      if (skipped) return false
      skipped = true
      j++
    }
  }

  return true
}

function hasFuzzyWordMatch(token: string, words: string[]): boolean {
  if (token.length < 4) return false

  for (const word of words) {
    if (word.length < 4) continue
    if (isWithinEditDistanceOne(token, word)) return true
    if (
      word.length > token.length &&
      isWithinEditDistanceOne(token, word.slice(0, token.length))
    ) {
      return true
    }
  }

  return false
}

function scoreToken(entry: BusinessSearchIndexEntry, token: string): number {
  let tokenScore = 0

  if (entry.nameWords.some(word => word === token)) {
    tokenScore = Math.max(tokenScore, 55)
  } else if (entry.nameWords.some(word => word.startsWith(token))) {
    tokenScore = Math.max(tokenScore, 45)
  } else if (entry.nameNormalized.includes(token)) {
    tokenScore = Math.max(tokenScore, 30)
  }

  if (entry.categoriesWords.some(word => word === token)) {
    tokenScore = Math.max(tokenScore, 42)
  } else if (entry.categoriesWords.some(word => word.startsWith(token))) {
    tokenScore = Math.max(tokenScore, 35)
  } else if (entry.categoriesNormalized.includes(token)) {
    tokenScore = Math.max(tokenScore, 24)
  }

  if (tokenScore === 0) {
    if (entry.neighborhoodNormalized.includes(token)) {
      tokenScore = 16
    } else if (entry.descriptionNormalized.includes(token)) {
      tokenScore = 12
    } else if (
      hasFuzzyWordMatch(token, entry.nameWords) ||
      hasFuzzyWordMatch(token, entry.categoriesWords)
    ) {
      tokenScore = 14
    }
  }

  return tokenScore
}

export function scoreBusinessMatch(
  entry: BusinessSearchIndexEntry,
  normalizedQuery: string,
  tokens: string[]
): number {
  if (tokens.length === 0) return 0

  let totalScore = 0

  for (const token of tokens) {
    const tokenScore = scoreToken(entry, token)
    if (tokenScore === 0) return 0
    totalScore += tokenScore
  }

  if (entry.nameNormalized === normalizedQuery) {
    totalScore += 120
  } else if (entry.nameNormalized.startsWith(normalizedQuery)) {
    totalScore += 90
  } else if (entry.nameNormalized.includes(normalizedQuery)) {
    totalScore += 60
  } else if (entry.categoriesNormalized.includes(normalizedQuery)) {
    totalScore += 40
  }

  if (entry.isTopCompanies) totalScore += 8
  if (entry.isPremium) totalScore += 5
  if (entry.isVerified) totalScore += 2

  return totalScore
}

function isWithinDistanceKm(
  entry: BusinessSearchIndexEntry,
  maxDistanceKm: number,
  origin: { latitude: number; longitude: number }
): boolean {
  const addresses = entry.businessAddresses
  if (!addresses || addresses.length === 0) return false

  return addresses.some(addr => {
    if (
      typeof addr.latitude !== 'number' ||
      typeof addr.longitude !== 'number' ||
      Number.isNaN(addr.latitude) ||
      Number.isNaN(addr.longitude)
    ) {
      return false
    }

    const distKm = distanceBetween(
      [origin.latitude, origin.longitude],
      [addr.latitude, addr.longitude]
    )
    return distKm <= maxDistanceKm
  })
}

export function toPublicCardData(
  entry: BusinessSearchIndexEntry
): BusinessSearchCardData {
  return {
    id: entry.id,
    name: entry.name,
    slug: entry.slug,
    logoImageUrl: entry.logoImageUrl,
    category: entry.category,
    categories: entry.categories,
    openingHours: entry.openingHours,
    holidayExceptions: entry.holidayExceptions,
    isPremium: entry.isPremium,
    isVerified: entry.isVerified,
    isTopCompanies: entry.isTopCompanies,
    businessAddresses: entry.businessAddresses,
    reviewCount: entry.reviewCount,
    rating: entry.rating,
  }
}

export function filterAndRankBusinesses(
  entries: BusinessSearchIndexEntry[],
  options: SearchBusinessesOptions
): BusinessSearchCardData[] {
  const {
    query = '',
    category = null,
    distanceKm = null,
    origin = defaultCoordinates,
    limit = 50,
  } = options

  const normalizedQuery = normalizeSearchText(query)
  const tokens = tokenizeSearchQuery(query)
  const hasQuery = normalizedQuery.length >= 2 && tokens.length > 0
  const normalizedCategory =
    category && category !== 'Todos' ? normalizeSearchText(category) : null

  const scored: Array<{ entry: BusinessSearchIndexEntry; score: number }> = []

  for (const entry of entries) {
    if (normalizedCategory) {
      const matchesCategory = entry.categories.some(
        cat => normalizeSearchText(cat) === normalizedCategory
      )
      if (!matchesCategory) continue
    }

    if (typeof distanceKm === 'number' && distanceKm > 0) {
      if (!isWithinDistanceKm(entry, distanceKm, origin)) continue
    }

    if (hasQuery) {
      const score = scoreBusinessMatch(entry, normalizedQuery, tokens)
      if (score === 0) continue
      scored.push({ entry, score })
    } else {
      const baseScore =
        (entry.isTopCompanies ? 100 : 0) + (entry.isPremium ? 20 : 0)
      scored.push({ entry, score: baseScore })
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    if (Boolean(b.entry.isTopCompanies) !== Boolean(a.entry.isTopCompanies)) {
      return b.entry.isTopCompanies ? 1 : -1
    }
    return b.entry.createdAt - a.entry.createdAt
  })

  return scored.slice(0, limit).map(item => toPublicCardData(item.entry))
}
