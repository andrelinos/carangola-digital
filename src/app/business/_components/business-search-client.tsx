'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getPaginatedProfiles,
  type PublicProfileCardData,
} from '@/actions/business/get-paginated-profiles'
import { BusinessCard } from '@/components/business/business-card'

interface InitialProfilesPayload {
  profiles: PublicProfileCardData[]
  lastDocId: string | null
  hasMore: boolean
  totalCount?: number
  reachedLimit?: boolean
}

interface Props {
  initialProfiles: InitialProfilesPayload
  initialCategory?: string
  initialSearchTerm?: string
  initialDistance?: string
}

import { Search, X } from 'lucide-react'

export function BusinessSearchClient({
  initialProfiles,
  initialCategory = 'Todos',
  initialSearchTerm = '',
  initialDistance = 'any',
}: Props) {
  const router = useRouter()
  const [category, setCategory] = useState(initialCategory)

  const [profiles, setProfiles] = useState<PublicProfileCardData[]>(
    initialProfiles.profiles
  )
  const [profilesLastId, setProfilesLastId] = useState<string | null>(
    initialProfiles.lastDocId
  )
  const [profilesHasMore, setProfilesHasMore] = useState(
    initialProfiles.hasMore
  )
  const [reachedLimit, setReachedLimit] = useState(
    Boolean(initialProfiles.reachedLimit)
  )
  const [totalCount, setTotalCount] = useState(
    initialProfiles.totalCount ?? initialProfiles.profiles.length
  )

  const [loading, setLoading] = useState(false)
  const loaderRef = useRef<HTMLDivElement>(null)

  const isSearchMode =
    initialSearchTerm.trim().length >= 2 || initialDistance !== 'any'

  const loadMore = useCallback(async () => {
    // Disable infinite scroll if we are in text search mode
    if (loading || !profilesHasMore || isSearchMode) return

    setLoading(true)
    try {
      const res = await getPaginatedProfiles(
        category === 'Todos' ? null : category,
        profilesLastId,
        25
      )
      setProfiles(prev => [...prev, ...res.profiles])
      setProfilesLastId(res.lastDocId)
      setProfilesHasMore(res.hasMore)
      setReachedLimit(Boolean(res.reachedLimit))
      if (typeof res.totalCount === 'number') setTotalCount(res.totalCount)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [category, profilesLastId, profilesHasMore, loading, isSearchMode])

  const prevParams = useRef({
    initialSearchTerm,
    initialCategory,
    initialDistance,
  })

  if (
    prevParams.current.initialSearchTerm !== initialSearchTerm ||
    prevParams.current.initialCategory !== initialCategory ||
    prevParams.current.initialDistance !== initialDistance
  ) {
    prevParams.current = { initialSearchTerm, initialCategory, initialDistance }
    setProfiles(initialProfiles.profiles)
    setProfilesLastId(initialProfiles.lastDocId)
    setProfilesHasMore(initialProfiles.hasMore)
    setReachedLimit(Boolean(initialProfiles.reachedLimit))
    setTotalCount(initialProfiles.totalCount ?? initialProfiles.profiles.length)
    setCategory(initialCategory)
  }

  function clearSearch() {
    router.push('/business#explorar')
  }

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && !loading) {
          loadMore()
        }
      },
      { threshold: 0.1 }
    )

    if (loaderRef.current) {
      observer.observe(loaderRef.current)
    }

    return () => observer.disconnect()
  }, [loadMore, loading])

  return (
    <div className="flex flex-col gap-5 pt-5 pb-8">
      {/* Dynamic Header for Search */}
      <div className="flex flex-col items-center gap-4 text-center">
        {isSearchMode ||
        initialCategory !== 'Todos' ||
        initialDistance !== 'any' ? (
          <div className="flex items-center gap-3">
            <div className="border-primary/20 bg-primary/10 text-primary flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm">
              <Search className="size-4" />
              <p>
                Buscando por:{' '}
                <strong className="font-bold">
                  {initialSearchTerm || 'Todos os termos'}
                </strong>{' '}
                em <strong className="font-bold">{initialCategory}</strong>
                {initialDistance !== 'any' && (
                  <span> (+ {initialDistance} km)</span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={clearSearch}
              className="flex items-center justify-center rounded-full bg-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
              title="Limpar busca"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-full bg-slate-100 px-4 py-1.5 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <span className="relative flex size-2">
              <span className="bg-primary absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"></span>
              <span className="bg-primary relative inline-flex size-2 rounded-full"></span>
            </span>
            <p>Mostrando todas as empresas</p>
          </div>
        )}
      </div>

      {/* Results Grid */}
      <AnimatePresence mode="wait">
        <motion.div
          key={category}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98 }}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        >
          {profiles.map((profile, i) => (
            <BusinessCard
              key={`${profile.id}-${String(i)}`}
              profile={profile}
            />
          ))}
        </motion.div>
      </AnimatePresence>

      {/* Loading / End Reach */}
      <div
        ref={loaderRef}
        className="mt-6 flex flex-col items-center justify-center gap-4 py-6"
      >
        {loading && (
          <div className="flex items-center gap-3">
            <div className="bg-primary size-3 animate-bounce rounded-full [animation-delay:-0.3s]"></div>
            <div className="bg-primary size-3 animate-bounce rounded-full [animation-delay:-0.15s]"></div>
            <div className="bg-primary size-3 animate-bounce rounded-full"></div>
          </div>
        )}

        {!loading && !profilesHasMore && profiles.length > 0 && (
          <div className="flex flex-col items-center gap-2 text-center text-slate-400">
            <div className="mb-2 h-px w-24 bg-slate-200 dark:bg-slate-800"></div>
            {reachedLimit ? (
              <p className="text-sm font-medium">
                Exibindo {profiles.length} de {totalCount} empresas. Use a busca
                ou filtre por categoria para ver mais resultados.
              </p>
            ) : (
              <p className="text-sm font-medium italic">
                Você chegou ao final da lista
              </p>
            )}
          </div>
        )}

        {!loading && profiles.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center text-slate-500">
            <p className="font-medium">Nenhum estabelecimento encontrado.</p>
          </div>
        )}
      </div>
    </div>
  )
}
