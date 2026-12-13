'use client'

import {
  ExternalLink,
  Loader2,
  MapPin,
  Search,
  Settings,
  Shield,
  Star,
  Store,
  User,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { Session } from 'next-auth'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import type { ProfileDataProps } from '@/_types/profile-data'
import { updateBeaconState } from '@/actions/business/update-beacon-state'
import { userToggleFeaturedBusiness } from '@/actions/business/user-toggle-featured-business'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ManageBusinessModal } from './manage-business-modal'

interface Props {
  session: Session
  profiles: ProfileDataProps[]
}

export function FormManage({ session, profiles }: Props) {
  const router = useRouter()
  const [profileId, setProfileId] = useState<string | undefined>('')
  const [searchTerms, setSearchTerms] = useState('')
  const [isTogglingFeature, setIsTogglingFeature] = useState<string | null>(
    null
  )
  const [isTogglingBeacon, setIsTogglingBeacon] = useState<string | null>(null)
  const [listProfiles, setListProfiles] = useState<ProfileDataProps[] | null>(
    profiles
  )

  useEffect(() => {
    const result =
      profiles?.filter(profile => {
        const profileLowerCase =
          profile?.name?.toLowerCase() || profile?.slug?.toLowerCase() || ''
        const termsLowerCase = searchTerms?.toLowerCase()
        return profileLowerCase.includes(termsLowerCase)
      }) || []

    setListProfiles(result)
  }, [searchTerms, profiles])

  const handleToggleBeacon = async (profile: ProfileDataProps) => {
    if (!profile.id) return

    const isCurrentlyActive = Boolean(
      profile.isBeaconActive ||
        (profile.beaconActiveIndexes && profile.beaconActiveIndexes.length > 0)
    )
    const hasCoords = Boolean(
      profile.businessAddresses?.some(addr => addr.latitude && addr.longitude)
    )

    if (!isCurrentlyActive && !hasCoords) {
      toast.info('Defina primeiro a localização do negócio no mapa.')
      router.push(`/business/${profile.slug}#mapa-negocio`)
      return
    }

    const nextIndexes = isCurrentlyActive ? [] : [0]
    setIsTogglingBeacon(profile.id)

    try {
      const result = await updateBeaconState(profile.id, nextIndexes)
      if (result.success) {
        toast.success(
          !isCurrentlyActive
            ? 'Negócio ativado no mapa!'
            : 'Negócio ocultado do mapa.'
        )
        setListProfiles(prev =>
          prev
            ? prev.map(p =>
                p.id === profile.id
                  ? {
                      ...p,
                      isBeaconActive: !isCurrentlyActive,
                      beaconActiveIndexes: nextIndexes,
                    }
                  : p
              )
            : null
        )
      } else {
        toast.error(result.error || 'Erro ao atualizar mapa.')
      }
    } catch {
      toast.error('Erro ao processar a ação. Tente novamente.')
    } finally {
      setIsTogglingBeacon(null)
    }
  }

  const handleToggleFeature = async (
    profileId: string,
    currentStatus: boolean
  ) => {
    setIsTogglingFeature(profileId)
    try {
      const result = await userToggleFeaturedBusiness({
        profileId,
        isFeatured: !currentStatus,
      })

      if (result.success) {
        toast.success(result.message)
        // Optimistic update locally
        setListProfiles(prev =>
          prev
            ? prev.map(p =>
                p.id === profileId ? { ...p, isFeatured: !currentStatus } : p
              )
            : null
        )
      } else {
        toast.error(result.message)
      }
    } catch (error) {
      toast.error('Erro ao processar a ação. Tente novamente.')
    } finally {
      setIsTogglingFeature(null)
    }
  }

  const selectedProfile = profiles.find(p => p.id === profileId)

  return (
    <div className="flex w-full flex-col gap-8 pb-10">
      {/* Header Area */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            Meus Negócios
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
            Gerencie o perfil, assinaturas e administradores das suas empresas.
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="relative max-w-md">
        <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-slate-400" />
        <Input
          type="search"
          placeholder="Buscar negócio por nome..."
          className="h-12 rounded-xl border-slate-200 bg-white pl-11 font-medium shadow-sm transition-all focus:border-blue-500 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:ring-blue-900"
          value={searchTerms}
          onChange={e => setSearchTerms(e.target.value)}
        />
      </div>

      {/* Business Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {listProfiles?.map(profile => {
          const isOwner = session?.user?.id === profile.userId
          const isBeaconOn = Boolean(
            profile.isBeaconActive ||
              (profile.beaconActiveIndexes &&
                profile.beaconActiveIndexes.length > 0)
          )

          return (
            <Card
              key={profile.id}
              className="group border-border bg-card hover:border-primary/40 overflow-hidden shadow-xs transition-all duration-200 hover:shadow-md"
            >
              <CardContent className="flex h-full flex-col p-5">
                <div className="mb-4 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
                      <Store className="size-5" />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold tracking-wider uppercase ${
                          profile.planActive?.planType === 'pro' ||
                          profile.planActive?.planType === 'master'
                            ? 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'border-border bg-secondary text-secondary-foreground'
                        }`}
                      >
                        {profile.planActive?.planType || 'Grátis'}
                      </Badge>
                      {profile.isFeatured && (
                        <Badge className="gap-1 border-0 bg-amber-500 text-[10px] font-bold tracking-wider text-white uppercase">
                          <Star className="size-2.5 fill-white" />
                          Destaque
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <h2
                    className="text-card-foreground group-hover:text-primary truncate text-lg font-bold tracking-tight transition-colors"
                    title={profile.name || profile.slug}
                  >
                    {profile.name || profile.slug}
                  </h2>
                  <div className="mt-2.5 flex flex-col gap-1.5">
                    <div className="text-muted-foreground flex items-center gap-2 text-xs">
                      <Shield className="size-3.5 text-emerald-500" />
                      <span className="font-medium">
                        {isOwner ? 'Proprietário' : 'Administrador'}
                      </span>
                    </div>
                    <div className="text-muted-foreground flex items-center gap-2 text-xs">
                      <User className="text-primary/70 size-3.5" />
                      <span className="font-medium">
                        {profile.admins?.length || 0} gerente(s)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-border/70 mt-auto flex flex-col gap-2 border-t pt-3.5">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        profile.id &&
                        handleToggleFeature(profile.id, !!profile.isFeatured)
                      }
                      disabled={!profile.id || isTogglingFeature === profile.id}
                      className={`h-9 rounded-lg text-xs font-semibold transition-all ${
                        profile.isFeatured
                          ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:text-amber-300'
                          : 'border-border bg-secondary/60 text-muted-foreground hover:bg-accent hover:text-foreground'
                      }`}
                    >
                      {isTogglingFeature === profile.id ? (
                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      ) : (
                        <Star
                          className={`mr-1.5 size-3.5 ${profile.isFeatured ? 'fill-current' : ''}`}
                        />
                      )}
                      {profile.isFeatured ? 'Em Destaque' : 'Destacar'}
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleBeacon(profile)}
                      disabled={!profile.id || isTogglingBeacon === profile.id}
                      className={`h-9 rounded-lg text-xs font-semibold transition-all ${
                        isBeaconOn
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                          : 'border-border bg-secondary/60 text-muted-foreground hover:bg-accent hover:text-foreground'
                      }`}
                    >
                      {isTogglingBeacon === profile.id ? (
                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      ) : (
                        <MapPin
                          className={`mr-1.5 size-3.5 ${isBeaconOn ? 'fill-current' : ''}`}
                        />
                      )}
                      {isBeaconOn ? 'No Mapa' : 'Ativar Mapa'}
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      onClick={() => router.push(`/business/${profile.slug}`)}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-lg text-xs font-semibold"
                    >
                      <ExternalLink className="mr-1.5 size-3.5" />
                      Editar Página
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setProfileId(profile.id)}
                      className="h-9 rounded-lg text-xs font-semibold"
                    >
                      <Settings className="mr-1.5 size-3.5" />
                      Gerenciar
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Empty State */}
      {listProfiles?.length === 0 && (
        <div className="mt-4 flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white py-24 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 rounded-full bg-slate-50 p-4 dark:bg-slate-800">
            <Store className="size-10 text-slate-400 dark:text-slate-500" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Nenhum negócio encontrado
          </h2>
          <p className="mt-2 max-w-sm font-medium text-slate-500 dark:text-slate-400">
            Você ainda não gerencia nenhum negócio ou a busca não retornou
            resultados.
          </p>
        </div>
      )}

      {/* Modal */}
      {selectedProfile && (
        <ManageBusinessModal
          session={session}
          profile={selectedProfile}
          isOpen={!!profileId}
          onOpenChange={open => {
            if (!open) setProfileId('')
          }}
        />
      )}
    </div>
  )
}
