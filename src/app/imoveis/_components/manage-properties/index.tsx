'use client'

import {
  Home,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Star,
  Tag,
  Trash2,
} from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import type { PropertyProps } from '@/_types/property'
import { deleteProperty } from '@/actions/properties/delete-property'
import { userToggleFeaturedProperty } from '@/actions/properties/user-toggle-featured-property'
import { userTogglePropertyBeacon } from '@/actions/properties/user-toggle-property-beacon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatPrice } from '@/utils/format-price'
import { AddPropertyModal } from './add-property-modal'
import { DeletePropertyModal } from './delete-property-modal'

interface PropertyComponentProps {
  data: PropertyProps[]
}

export function PropertyComponentAdmin({ data }: PropertyComponentProps) {
  const router = useRouter()

  const [properties, setProperties] = useState<PropertyProps[]>(data)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [termsToSearch, setTermsToSearch] = useState('')

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [_isDeleting, setIsDeleting] = useState(false)
  const [propertyToDelete, setPropertyToDelete] =
    useState<PropertyProps | null>(null)
  const [isTogglingFeature, setIsTogglingFeature] = useState<string | null>(
    null
  )
  const [isTogglingBeacon, setIsTogglingBeacon] = useState<string | null>(null)

  // NOVO: useEffect ajustado com delay para evitar conflito de hidratação/rotas
  useEffect(() => {
    const checkHash = setTimeout(() => {
      if (
        typeof window !== 'undefined' &&
        window.location.hash === '#anunciar'
      ) {
        setIsModalOpen(true)

        // Limpa a hash da URL sem disparar eventos de navegação que fecham o modal
        window.history.replaceState(
          null,
          '',
          window.location.pathname + window.location.search
        )
      }
    }, 150) // 150ms é o suficiente para a DOM estar pronta

    return () => clearTimeout(checkHash)
  }, [])

  const handleView = (id: string) => {
    router.push(`/imoveis/${id}`)
  }

  /**
   * Abre o modal de confirmação de exclusão
   */
  const handleOpenDeleteModal = (id: string) => {
    const property = properties.find(p => p.id === id)
    if (property) {
      setPropertyToDelete(property)
      setIsDeleteModalOpen(true)
    }
  }

  /**
   * Fecha o modal de confirmação de exclusão
   */
  const handleCloseDeleteModal = () => {
    setIsDeleteModalOpen(false)
    setPropertyToDelete(null)
  }

  const handleConfirmDelete = async () => {
    if (propertyToDelete) {
      setIsDeleting(true)

      try {
        const result = await deleteProperty({
          propertyId: propertyToDelete.id,
        })

        if (result.success) {
          setProperties(prevProperties =>
            prevProperties.filter(p => p.id !== propertyToDelete.id)
          )

          handleCloseDeleteModal()
        } else {
          console.error('Erro no processo')
        }
      } catch (_error) {
        console.error('Falha ao tentar excluir:')
      } finally {
        setIsDeleting(false)
      }
    }
  }

  const handleToggleBeacon = async (property: PropertyProps) => {
    const currentStatus = Boolean(property.isBeaconActive)

    if (!currentStatus && (!property.latitude || !property.longitude)) {
      toast.info('Defina primeiro a localização do imóvel no mapa.')
      router.push(`/imoveis/${property.slug}#mapa-imovel`)
      return
    }

    setIsTogglingBeacon(property.id)
    try {
      const result = await userTogglePropertyBeacon({
        propertyId: property.id,
        isBeaconActive: !currentStatus,
      })

      if (result.success) {
        toast.success(
          result.message ||
            (!currentStatus
              ? 'Imóvel ativado no mapa!'
              : 'Imóvel ocultado do mapa.')
        )
        setProperties(prev =>
          prev.map(p =>
            p.id === property.id ? { ...p, isBeaconActive: !currentStatus } : p
          )
        )
      } else {
        toast.error(result.message)
      }
    } catch {
      toast.error('Erro ao processar a ação. Tente novamente.')
    } finally {
      setIsTogglingBeacon(null)
    }
  }

  const handleToggleFeature = async (
    propertyId: string,
    currentStatus: boolean
  ) => {
    setIsTogglingFeature(propertyId)
    try {
      const result = await userToggleFeaturedProperty({
        propertyId,
        isFeatured: !currentStatus,
      })

      if (result.success) {
        toast.success(result.message)
        // Optimistic update locally
        setProperties(prev =>
          prev.map(p =>
            p.id === propertyId ? { ...p, isFeatured: !currentStatus } : p
          )
        )
      } else {
        toast.error(result.message)
      }
    } catch {
      toast.error('Erro ao processar a ação. Tente novamente.')
    } finally {
      setIsTogglingFeature(null)
    }
  }

  const handleNew = () => {
    setIsModalOpen(true)
  }

  const onCloseModal = () => {
    setIsModalOpen(false)
  }

  useEffect(() => {
    if (!data) {
      setProperties([])
      return
    }

    const normalizedSearch = termsToSearch.toLowerCase()
    const result = data.filter(property => {
      const propertyTitle = (property.title || '').toLowerCase()
      return propertyTitle.includes(normalizedSearch)
    })

    setProperties(result)
  }, [data, termsToSearch])

  return (
    <div className="flex w-full flex-col gap-8 pb-10">
      {/* Header Area */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            Meus Imóveis
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
            Gerencie seus imóveis cadastrados, status e valores.
          </p>
        </div>
        <Button
          onClick={handleNew}
          className="flex w-fit items-center gap-2 rounded-xl bg-blue-600 px-6 font-bold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700"
        >
          <Plus className="size-4" />
          Novo Imóvel
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="overflow-hidden border-slate-200 bg-blue-600 shadow-sm dark:border-slate-800 dark:bg-blue-700">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-blue-100">
              Total de Imóveis
            </p>
            <p className="mt-2 text-3xl font-bold text-white">
              {properties.length}
            </p>
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Disponíveis
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
              {properties.filter(p => p.status === 'Disponível').length}
            </p>
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Alugados / Vendidos
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
              {properties.filter(p => p.status !== 'Disponível').length}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-slate-400" />
        <Input
          type="search"
          placeholder="Buscar por título ou endereço..."
          className="h-12 rounded-xl border-slate-200 bg-white pl-11 font-medium shadow-sm transition-all focus:border-blue-500 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:ring-blue-900"
          value={termsToSearch}
          onChange={e => setTermsToSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {properties.map(property => {
          const thumbUrl = property.thumbnail || property.images?.[0]?.url

          return (
            <Card
              key={property.id}
              className="group border-border bg-card hover:border-primary/40 overflow-hidden shadow-xs transition-all duration-200 hover:shadow-md"
            >
              <CardContent className="flex h-full flex-col p-0">
                {/* Compact Media / Header Banner */}
                <div className="from-primary/15 via-primary/5 to-secondary relative h-32 w-full overflow-hidden bg-linear-to-br">
                  {thumbUrl ? (
                    <Image
                      src={thumbUrl}
                      alt={property.title}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    />
                  ) : (
                    <div className="text-primary/60 flex h-full w-full flex-col items-center justify-center gap-1.5">
                      <Home className="size-7" />
                      <span className="text-xs font-medium">Sem foto</span>
                    </div>
                  )}

                  {/* Subtle gradient for badge legibility */}
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/45 via-transparent to-black/20" />

                  {/* Top-left Status + Featured Badges */}
                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className={`border text-[10px] font-bold tracking-wider uppercase shadow-xs backdrop-blur-md ${
                        property.status === 'Disponível'
                          ? 'border-emerald-500/30 bg-emerald-500/90 text-white'
                          : property.status === 'Alugado'
                            ? 'border-amber-500/30 bg-amber-500/90 text-white'
                            : 'border-border bg-background/90 text-foreground'
                      }`}
                    >
                      {property.status}
                    </Badge>
                    {property.isFeatured && (
                      <Badge className="gap-1 border-0 bg-amber-500 text-[10px] font-bold tracking-wider text-white uppercase shadow-xs">
                        <Star className="size-2.5 fill-white" />
                        Destaque
                      </Badge>
                    )}
                  </div>

                  {/* Top-right Delete button */}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleOpenDeleteModal(property.id)}
                    className="bg-background/85 text-muted-foreground hover:bg-destructive hover:text-destructive-foreground absolute top-2.5 right-2.5 size-8 rounded-full shadow-xs backdrop-blur-md transition-colors"
                    title="Excluir Imóvel"
                    aria-label={`Excluir ${property.title}`}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>

                  {/* Bottom-left Price Tag */}
                  <div className="bg-background/90 text-primary absolute bottom-2.5 left-3 rounded-lg px-2.5 py-1 text-sm font-extrabold shadow-xs backdrop-blur-md">
                    {formatPrice(Number(property.price))}
                  </div>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-4">
                  <div className="mb-3">
                    <h2
                      className="text-card-foreground group-hover:text-primary truncate text-base font-bold tracking-tight transition-colors"
                      title={property.title}
                    >
                      {property.title}
                    </h2>
                    <div className="mt-2 flex flex-col gap-1.5">
                      <div className="text-muted-foreground flex items-center gap-2 text-xs">
                        <MapPin className="text-primary/70 size-3.5 shrink-0" />
                        <span className="truncate font-medium">
                          {property.address || 'Endereço não informado'}
                        </span>
                      </div>
                      <div className="text-muted-foreground flex items-center gap-2 text-xs">
                        <Tag className="text-primary/70 size-3.5 shrink-0" />
                        <span className="font-medium">
                          {property.listingType} • {property.type}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="border-border/70 mt-auto flex flex-col gap-2 border-t pt-3">
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleToggleFeature(
                            property.id,
                            !!property.isFeatured
                          )
                        }
                        disabled={isTogglingFeature === property.id}
                        className={`h-9 rounded-lg text-xs font-semibold transition-all ${
                          property.isFeatured
                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:text-amber-300'
                            : 'border-border bg-secondary/60 text-muted-foreground hover:bg-accent hover:text-foreground'
                        }`}
                      >
                        {isTogglingFeature === property.id ? (
                          <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                        ) : (
                          <Star
                            className={`mr-1.5 size-3.5 ${property.isFeatured ? 'fill-current' : ''}`}
                          />
                        )}
                        {property.isFeatured ? 'Em Destaque' : 'Destacar'}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleBeacon(property)}
                        disabled={isTogglingBeacon === property.id}
                        className={`h-9 rounded-lg text-xs font-semibold transition-all ${
                          property.isBeaconActive
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                            : 'border-border bg-secondary/60 text-muted-foreground hover:bg-accent hover:text-foreground'
                        }`}
                      >
                        {isTogglingBeacon === property.id ? (
                          <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                        ) : (
                          <MapPin
                            className={`mr-1.5 size-3.5 ${property.isBeaconActive ? 'fill-current' : ''}`}
                          />
                        )}
                        {property.isBeaconActive ? 'No Mapa' : 'Ativar Mapa'}
                      </Button>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => handleView(property.slug)}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 w-full rounded-lg text-xs font-semibold shadow-xs transition-all"
                    >
                      <Pencil className="mr-1.5 size-3.5" />
                      Gerenciar e Editar Imóvel
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {properties?.length === 0 && (
        <div className="border-border bg-card mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed py-20 text-center">
          <div className="bg-secondary mb-4 rounded-full p-4">
            <Home className="text-muted-foreground size-10" />
          </div>
          <h2 className="text-foreground text-xl font-bold">
            Nenhum imóvel {termsToSearch ? 'encontrado' : 'cadastrado'}
          </h2>
          <p className="text-muted-foreground mt-2 max-w-sm font-medium">
            {termsToSearch
              ? 'A busca não retornou resultados.'
              : 'Você ainda não possui imóveis cadastrados na plataforma.'}
          </p>
          {!termsToSearch && (
            <Button
              onClick={handleNew}
              className="bg-primary text-primary-foreground hover:bg-primary/90 mt-6 h-10 rounded-xl px-6 font-bold shadow-sm transition-all"
            >
              <Plus className="mr-2 size-4" />
              Cadastrar Imóvel
            </Button>
          )}
        </div>
      )}

      <AddPropertyModal isOpen={isModalOpen} onClose={onCloseModal} />

      <DeletePropertyModal
        isOpen={isDeleteModalOpen}
        onClose={handleCloseDeleteModal}
        onConfirm={handleConfirmDelete}
        propertyName={propertyToDelete?.title || ''}
      />
    </div>
  )
}
