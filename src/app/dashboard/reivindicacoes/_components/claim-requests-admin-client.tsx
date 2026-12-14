'use client'

import {
  Check,
  Clock,
  ExternalLink,
  Loader2,
  Mail,
  Search,
  ShieldCheck,
  Store,
  User,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  approveClaimRequest,
  type ClaimRequestItem,
  type ClaimRequestStatus,
  rejectClaimRequest,
} from '@/actions/business/manage-claim-requests.action'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

interface Props {
  initialClaims: ClaimRequestItem[]
}

type StatusFilter = 'all' | ClaimRequestStatus

const STATUS_BADGE_MAP: Record<
  ClaimRequestStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'Pendente',
    className:
      'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  },
  approved: {
    label: 'Aprovada',
    className:
      'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
  rejected: {
    label: 'Recusada',
    className: 'border-destructive/30 bg-destructive/15 text-destructive',
  },
}

function formatDateTime(timestamp: number): string {
  if (!timestamp) return '—'
  return new Date(timestamp).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

export function ClaimRequestsAdminClient({ initialClaims }: Props) {
  const [claims, setClaims] = useState<ClaimRequestItem[]>(initialClaims)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending')

  const [approveTarget, setApproveTarget] = useState<ClaimRequestItem | null>(
    null
  )
  const [rejectTarget, setRejectTarget] = useState<ClaimRequestItem | null>(
    null
  )
  const [rejectionReason, setRejectionReason] = useState('')
  const [processingId, setProcessingId] = useState<string | null>(null)

  const counts = useMemo(() => {
    let pending = 0
    let approved = 0
    let rejected = 0

    for (const item of claims) {
      if (item.status === 'pending') pending++
      else if (item.status === 'approved') approved++
      else if (item.status === 'rejected') rejected++
    }

    return { total: claims.length, pending, approved, rejected }
  }, [claims])

  const filteredClaims = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return claims.filter(item => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (!query) return true

      return (
        item.protocolCode.toLowerCase().includes(query) ||
        item.profileName.toLowerCase().includes(query) ||
        item.profileSlug.toLowerCase().includes(query) ||
        (item.userName?.toLowerCase().includes(query) ?? false) ||
        (item.userEmail?.toLowerCase().includes(query) ?? false)
      )
    })
  }, [claims, searchQuery, statusFilter])

  async function handleConfirmApprove() {
    if (!approveTarget) return
    setProcessingId(approveTarget.id)

    try {
      const result = await approveClaimRequest(approveTarget.id)
      if (!result.success) {
        toast.error(result.message)
        return
      }

      toast.success(result.message)
      const now = Date.now()
      setClaims(prev =>
        prev.map(item =>
          item.id === approveTarget.id
            ? { ...item, status: 'approved', reviewedAt: now, updatedAt: now }
            : item
        )
      )
      setApproveTarget(null)
    } catch {
      toast.error('Erro inesperado ao aprovar reivindicação.')
    } finally {
      setProcessingId(null)
    }
  }

  async function handleConfirmReject() {
    if (!rejectTarget) return
    setProcessingId(rejectTarget.id)

    try {
      const result = await rejectClaimRequest(rejectTarget.id, rejectionReason)
      if (!result.success) {
        toast.error(result.message)
        return
      }

      toast.success(result.message)
      const now = Date.now()
      setClaims(prev =>
        prev.map(item =>
          item.id === rejectTarget.id
            ? {
                ...item,
                status: 'rejected',
                rejectionReason: rejectionReason.trim() || null,
                reviewedAt: now,
                updatedAt: now,
              }
            : item
        )
      )
      setRejectTarget(null)
      setRejectionReason('')
    } catch {
      toast.error('Erro inesperado ao recusar reivindicação.')
    } finally {
      setProcessingId(null)
    }
  }

  return (
    <div className="flex flex-col gap-5 pb-10">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="border-border bg-card rounded-2xl border p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
              Pendentes
            </span>
            <Clock className="size-4 text-amber-500" />
          </div>
          <p className="text-card-foreground mt-2 text-2xl font-black">
            {counts.pending}
          </p>
        </div>

        <div className="border-border bg-card rounded-2xl border p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
              Aprovadas
            </span>
            <ShieldCheck className="size-4 text-emerald-500" />
          </div>
          <p className="text-card-foreground mt-2 text-2xl font-black">
            {counts.approved}
          </p>
        </div>

        <div className="border-border bg-card rounded-2xl border p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
              Recusadas
            </span>
            <X className="text-destructive size-4" />
          </div>
          <p className="text-card-foreground mt-2 text-2xl font-black">
            {counts.rejected}
          </p>
        </div>
      </div>

      {/* Search + Status Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="text-muted-foreground absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
          <Input
            type="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Buscar por protocolo (CD-...), empresa ou e-mail..."
            className="border-border bg-card h-10 rounded-xl pl-10 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { value: 'pending', label: `Pendentes (${counts.pending})` },
              { value: 'approved', label: `Aprovadas (${counts.approved})` },
              { value: 'rejected', label: `Recusadas (${counts.rejected})` },
              { value: 'all', label: `Todas (${counts.total})` },
            ] as const
          ).map(tab => (
            <Button
              key={tab.value}
              type="button"
              size="sm"
              variant={statusFilter === tab.value ? 'default' : 'outline'}
              onClick={() => setStatusFilter(tab.value)}
              className="h-9 rounded-lg text-xs"
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Claims List */}
      {filteredClaims.length === 0 ? (
        <div className="border-border bg-card flex flex-col items-center justify-center rounded-2xl border border-dashed py-16 text-center">
          <div className="bg-secondary text-muted-foreground mb-3 flex size-12 items-center justify-center rounded-2xl">
            <ShieldCheck className="size-6" />
          </div>
          <p className="text-card-foreground text-base font-semibold">
            Nenhuma reivindicação encontrada
          </p>
          <p className="text-muted-foreground mt-1 max-w-sm text-xs">
            Não há solicitações correspondentes ao filtro ou termo informado.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredClaims.map(claim => {
            const badge =
              STATUS_BADGE_MAP[claim.status] ?? STATUS_BADGE_MAP.pending
            const isBusy = processingId === claim.id

            return (
              <div
                key={claim.id}
                className="border-border bg-card hover:border-primary/30 flex flex-col justify-between gap-4 rounded-2xl border p-5 shadow-xs transition-colors lg:flex-row lg:items-center"
              >
                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="bg-primary/10 text-primary rounded-lg px-2.5 py-1 font-mono text-xs font-bold tracking-wider">
                      {claim.protocolCode}
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-[11px] font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </Badge>
                    <span className="text-muted-foreground text-xs">
                      Solicitado em {formatDateTime(claim.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1">
                    <div className="flex items-center gap-1.5 text-sm">
                      <Store className="text-primary size-4 shrink-0" />
                      <Link
                        href={`/business/${claim.profileSlug}`}
                        target="_blank"
                        className="text-card-foreground hover:text-primary inline-flex items-center gap-1 font-bold hover:underline"
                      >
                        {claim.profileName}
                        <ExternalLink className="text-muted-foreground size-3.5" />
                      </Link>
                    </div>

                    <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                      <User className="size-3.5 shrink-0" />
                      <span className="text-foreground font-medium">
                        {claim.userName || 'Sem nome'}
                      </span>
                    </div>

                    {claim.userEmail && (
                      <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                        <Mail className="size-3.5 shrink-0" />
                        <span>{claim.userEmail}</span>
                      </div>
                    )}
                  </div>

                  {claim.rejectionReason && (
                    <p className="bg-destructive/10 text-destructive rounded-lg px-3 py-1.5 text-xs">
                      <strong>Motivo da recusa:</strong> {claim.rejectionReason}
                    </p>
                  )}
                </div>

                {claim.status === 'pending' && (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setApproveTarget(claim)}
                      disabled={isBusy}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-lg px-4 text-xs font-semibold"
                    >
                      {isBusy ? (
                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      ) : (
                        <Check className="mr-1.5 size-3.5" />
                      )}
                      Aprovar e Transferir
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setRejectTarget(claim)
                        setRejectionReason('')
                      }}
                      disabled={isBusy}
                      className="border-destructive/30 text-destructive hover:bg-destructive/10 h-9 rounded-lg px-3 text-xs font-semibold"
                    >
                      <X className="mr-1 size-3.5" />
                      Recusar
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Approve Confirmation Dialog */}
      <Dialog
        open={Boolean(approveTarget)}
        onOpenChange={open => {
          if (!open) setApproveTarget(null)
        }}
      >
        <DialogContent className="border-border bg-card max-w-md sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-card-foreground">
              Aprovar reivindicação?
            </DialogTitle>
            <DialogDescription>
              Ao aprovar o protocolo{' '}
              <strong className="text-primary font-mono">
                {approveTarget?.protocolCode}
              </strong>
              , a empresa <strong>{approveTarget?.profileName}</strong> será
              transferida para{' '}
              <strong>
                {approveTarget?.userName || approveTarget?.userEmail}
              </strong>{' '}
              e marcada como verificada com proprietário.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setApproveTarget(null)}
              disabled={Boolean(processingId)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleConfirmApprove}
              disabled={Boolean(processingId)}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {processingId ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Check className="mr-2 size-4" />
              )}
              Confirmar transferência
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Confirmation Dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={open => {
          if (!open) setRejectTarget(null)
        }}
      >
        <DialogContent className="border-border bg-card max-w-md sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-card-foreground">
              Recusar reivindicação?
            </DialogTitle>
            <DialogDescription>
              Protocolo{' '}
              <strong className="text-primary font-mono">
                {rejectTarget?.protocolCode}
              </strong>{' '}
              — {rejectTarget?.profileName}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5 py-2">
            <label
              htmlFor="rejection-reason"
              className="text-muted-foreground text-xs font-medium"
            >
              Motivo (opcional)
            </label>
            <Input
              id="rejection-reason"
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              placeholder="Ex.: Não foi possível comprovar titularidade"
              className="h-10"
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectTarget(null)}
              disabled={Boolean(processingId)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmReject}
              disabled={Boolean(processingId)}
            >
              {processingId ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <X className="mr-2 size-4" />
              )}
              Confirmar recusa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
