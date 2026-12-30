'use client'

import {
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  MessageCircle,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import type {
  AppointmentStatus,
  DayOfWeekKey,
  SchedulingPlanKey,
  WeeklyAvailability,
} from '@/_types/scheduling'
import { updateAppointmentStatusAction } from '@/actions/scheduling/appointments'
import type {
  OwnerSchedulingDashboardData,
  SchedulableProfileSummary,
} from '@/actions/scheduling/get-scheduling-data'
import { saveSchedulingConfigAction } from '@/actions/scheduling/manage-config'
import {
  deleteSchedulingProfessionalAction,
  upsertSchedulingProfessionalAction,
} from '@/actions/scheduling/manage-professionals'
import {
  deleteSchedulingServiceAction,
  upsertSchedulingServiceAction,
} from '@/actions/scheduling/manage-services'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DEFAULT_WEEKLY_SCHEDULE,
  formatCentsBRL,
  formatPlanLimit,
  getSchedulingPlanList,
} from '@/configs/plans-scheduling'
import { buildOwnerToCustomerWhatsAppLink } from '@/lib/scheduling/whatsapp'

type TabKey = 'agenda' | 'services' | 'professionals' | 'settings' | 'plans'

const DAY_LABELS: Record<DayOfWeekKey, string> = {
  monday: 'Segunda',
  tuesday: 'Terça',
  wednesday: 'Quarta',
  thursday: 'Quinta',
  friday: 'Sexta',
  saturday: 'Sábado',
  sunday: 'Domingo',
}

const STATUS_BADGE: Record<
  AppointmentStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  pending: { label: 'Pendente', variant: 'outline' },
  confirmed: { label: 'Confirmado', variant: 'default' },
  completed: { label: 'Concluído', variant: 'secondary' },
  no_show: { label: 'Faltou', variant: 'destructive' },
  canceled: { label: 'Cancelado', variant: 'destructive' },
}

interface Props {
  profiles: SchedulableProfileSummary[]
  initialData: OwnerSchedulingDashboardData
  checkoutStatus?: string
}

export function SchedulingDashboardClient({
  profiles,
  initialData,
  checkoutStatus,
}: Props) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<TabKey>('agenda')
  const [data, setData] = useState(initialData)
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>(
    'all'
  )

  // Service form state
  const [serviceName, setServiceName] = useState('')
  const [serviceDesc, setServiceDesc] = useState('')
  const [serviceDuration, setServiceDuration] = useState(30)
  const [servicePriceReais, setServicePriceReais] = useState('')
  const [savingService, setSavingService] = useState(false)

  // Professional form state
  const [profName, setProfName] = useState('')
  const [profRole, setProfRole] = useState('')
  const [profSchedule, setProfSchedule] = useState<WeeklyAvailability>(
    DEFAULT_WEEKLY_SCHEDULE
  )
  const [savingProf, setSavingProf] = useState(false)

  // Config form state
  const [configState, setConfigState] = useState(initialData.config)
  const [newBlockedDate, setNewBlockedDate] = useState('')
  const [savingConfig, setSavingConfig] = useState(false)

  // Checkout state
  const [checkoutPlan, setCheckoutPlan] = useState<Exclude<
    SchedulingPlanKey,
    'free'
  > | null>(null)
  const [billingForm, setBillingForm] = useState({
    userName: '',
    cpfCnpj: '',
    phone: '',
    postalCode: '',
    address: '',
    addressNumber: '',
    province: '',
    city: 'Carangola',
  })
  const [startingCheckout, setStartingCheckout] = useState(false)

  useEffect(() => {
    setData(initialData)
    setConfigState(initialData.config)
  }, [initialData])

  useEffect(() => {
    if (checkoutStatus === 'sucesso') {
      toast.success(
        'Pagamento recebido! Seu plano de agendamento será ativado automaticamente em instantes.'
      )
    } else if (checkoutStatus === 'cancelado') {
      toast.info('Checkout cancelado.')
    }
  }, [checkoutStatus])

  const publicUrlPath = `/agendar/${data.profile.slug}`
  const plansList = getSchedulingPlanList(data.plansMap)
  const { activePlan } = data

  const filteredAppointments =
    statusFilter === 'all'
      ? data.appointments
      : data.appointments.filter(a => a.status === statusFilter)

  async function handleStatusChange(
    appointmentId: string,
    status: AppointmentStatus
  ) {
    const res = await updateAppointmentStatusAction({
      profileId: data.profile.id,
      appointmentId,
      status,
    })

    if (!res.success) {
      toast.error(res.error)
      return
    }

    setData(prev => ({
      ...prev,
      appointments: prev.appointments.map(a =>
        a.id === appointmentId ? { ...a, status } : a
      ),
    }))
    toast.success('Status atualizado!')
  }

  async function handleCreateService(e: React.FormEvent) {
    e.preventDefault()
    setSavingService(true)
    try {
      const parsedPrice = servicePriceReais.trim()
        ? Math.round(Number(servicePriceReais.replace(',', '.')) * 100)
        : null

      const res = await upsertSchedulingServiceAction({
        profileId: data.profile.id,
        name: serviceName,
        description: serviceDesc,
        durationMinutes: Number(serviceDuration),
        priceCents:
          parsedPrice !== null && Number.isFinite(parsedPrice)
            ? parsedPrice
            : null,
        isActive: true,
      })

      if (!res.success) {
        toast.error(res.error)
        return
      }

      setData(prev => ({
        ...prev,
        services: [res.service, ...prev.services],
      }))
      setServiceName('')
      setServiceDesc('')
      setServiceDuration(30)
      setServicePriceReais('')
      toast.success('Serviço adicionado!')
    } finally {
      setSavingService(false)
    }
  }

  async function handleDeleteService(serviceId: string) {
    const res = await deleteSchedulingServiceAction(data.profile.id, serviceId)
    if (!res.success) {
      toast.error(res.error)
      return
    }
    setData(prev => ({
      ...prev,
      services: prev.services.filter(s => s.id !== serviceId),
    }))
    toast.success('Serviço removido.')
  }

  async function handleCreateProfessional(e: React.FormEvent) {
    e.preventDefault()
    setSavingProf(true)
    try {
      const res = await upsertSchedulingProfessionalAction({
        profileId: data.profile.id,
        name: profName,
        role: profRole,
        isActive: true,
        weeklySchedule: profSchedule,
        serviceIds: [],
      })

      if (!res.success) {
        toast.error(res.error)
        return
      }

      setData(prev => ({
        ...prev,
        professionals: [res.professional, ...prev.professionals],
      }))
      setProfName('')
      setProfRole('')
      setProfSchedule(DEFAULT_WEEKLY_SCHEDULE)
      toast.success('Profissional adicionado!')
    } finally {
      setSavingProf(false)
    }
  }

  async function handleDeleteProfessional(professionalId: string) {
    const res = await deleteSchedulingProfessionalAction(
      data.profile.id,
      professionalId
    )
    if (!res.success) {
      toast.error(res.error)
      return
    }
    setData(prev => ({
      ...prev,
      professionals: prev.professionals.filter(p => p.id !== professionalId),
    }))
    toast.success('Profissional removido.')
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault()
    setSavingConfig(true)
    try {
      const res = await saveSchedulingConfigAction({
        profileId: data.profile.id,
        enabled: configState.enabled,
        confirmationMode: configState.confirmationMode,
        minAdvanceMinutes: Number(configState.minAdvanceMinutes),
        maxAdvanceDays: Number(configState.maxAdvanceDays),
        bufferMinutes: Number(configState.bufferMinutes),
        cancellationPolicyHours: Number(configState.cancellationPolicyHours),
        customWhatsappMessage: configState.customWhatsappMessage,
        blockedDates: configState.blockedDates,
      })

      if (!res.success) {
        toast.error(res.error)
        return
      }

      setConfigState(res.config)
      setData(prev => ({
        ...prev,
        config: res.config,
        profile: { ...prev.profile, schedulingEnabled: res.config.enabled },
      }))
      toast.success('Configurações salvas!')
    } finally {
      setSavingConfig(false)
    }
  }

  async function handleStartCheckout(e: React.FormEvent) {
    e.preventDefault()
    if (!checkoutPlan) return

    setStartingCheckout(true)
    try {
      const res = await fetch('/api/asaas/scheduling-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: data.profile.id,
          planType: checkoutPlan,
          ...billingForm,
        }),
      })

      const json = (await res.json()) as {
        checkoutUrl?: string
        error?: string
      }

      if (!res.ok || !json.checkoutUrl) {
        toast.error(json.error || 'Erro ao iniciar checkout')
        return
      }

      window.location.href = json.checkoutUrl
    } catch {
      toast.error('Erro de conexão ao iniciar pagamento')
    } finally {
      setStartingCheckout(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="border-border bg-card flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-foreground text-2xl font-bold tracking-tight">
              Agendamento Online
            </h1>
            <Badge variant="secondary">Plano {activePlan.title}</Badge>
            <Badge variant={configState.enabled ? 'default' : 'outline'}>
              {configState.enabled ? 'Ativo' : 'Desativado'}
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            Uso mensal: {data.monthlyAppointmentsCount} /{' '}
            {formatPlanLimit(activePlan.limits.maxMonthlyAppointments)}{' '}
            agendamentos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {profiles.length > 1 && (
            <select
              aria-label="Selecionar empresa"
              value={data.profile.id}
              onChange={e =>
                router.push(`/dashboard/agendamento?profileId=${e.target.value}`)
              }
              className="border-input bg-background text-foreground rounded-lg border px-3 py-2 text-sm"
            >
              {profiles.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const full = `${window.location.origin}${publicUrlPath}`
              navigator.clipboard.writeText(full)
              toast.success('Link público copiado!')
            }}
          >
            <Copy className="mr-1.5 size-4" />
            Copiar link
          </Button>
          <Button asChild size="sm">
            <Link href={publicUrlPath} target="_blank">
              <ExternalLink className="mr-1.5 size-4" />
              Ver página
            </Link>
          </Button>
        </div>
      </header>

      {/* Tabs */}
      <nav
        aria-label="Seções do agendamento"
        className="border-border flex flex-wrap gap-2 border-b pb-3"
      >
        {(
          [
            { key: 'agenda', label: 'Agenda', icon: CalendarClock },
            {
              key: 'services',
              label: `Serviços (${data.services.length}/${formatPlanLimit(activePlan.limits.maxServices)})`,
              icon: Wrench,
            },
            {
              key: 'professionals',
              label: `Profissionais (${data.professionals.length}/${formatPlanLimit(activePlan.limits.maxProfessionals)})`,
              icon: Users,
            },
            { key: 'settings', label: 'Configurações', icon: Settings },
            { key: 'plans', label: 'Planos', icon: CreditCard },
          ] as const
        ).map(tab => {
          const Icon = tab.icon
          const isActive = activeTab === tab.key
          return (
            <Button
              key={tab.key}
              type="button"
              variant={isActive ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab(tab.key)}
            >
              <Icon className="mr-1.5 size-4" />
              {tab.label}
            </Button>
          )
        })}
      </nav>

      {/* TAB: AGENDA */}
      {activeTab === 'agenda' && (
        <section className="space-y-4">
          {activePlan.features.analytics && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="border-border bg-card rounded-xl border p-4">
                <p className="text-muted-foreground text-xs">Total</p>
                <p className="text-foreground text-2xl font-bold">
                  {data.appointments.length}
                </p>
              </div>
              <div className="border-border bg-card rounded-xl border p-4">
                <p className="text-muted-foreground text-xs">Confirmados</p>
                <p className="text-foreground text-2xl font-bold">
                  {data.appointments.filter(a => a.status === 'confirmed').length}
                </p>
              </div>
              <div className="border-border bg-card rounded-xl border p-4">
                <p className="text-muted-foreground text-xs">Concluídos</p>
                <p className="text-foreground text-2xl font-bold">
                  {data.appointments.filter(a => a.status === 'completed').length}
                </p>
              </div>
              <div className="border-border bg-card rounded-xl border p-4">
                <p className="text-muted-foreground text-xs">Faltas</p>
                <p className="text-foreground text-2xl font-bold">
                  {data.appointments.filter(a => a.status === 'no_show').length}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {(
              ['all', 'pending', 'confirmed', 'completed', 'canceled'] as const
            ).map(status => (
              <Button
                key={status}
                type="button"
                size="sm"
                variant={statusFilter === status ? 'secondary' : 'ghost'}
                onClick={() => setStatusFilter(status)}
              >
                {status === 'all' ? 'Todos' : STATUS_BADGE[status].label}
              </Button>
            ))}
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="border-border bg-card rounded-2xl border p-8 text-center">
              <p className="text-muted-foreground text-sm">
                Nenhum agendamento encontrado neste filtro.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAppointments.map(appt => {
                const badge = STATUS_BADGE[appt.status]
                const waStatus =
                  appt.status === 'confirmed'
                    ? 'confirmed'
                    : appt.status === 'canceled'
                      ? 'canceled'
                      : 'pending'
                const waLink = buildOwnerToCustomerWhatsAppLink({
                  customerPhone: appt.customerPhone,
                  customerName: appt.customerName,
                  businessName: data.profile.name,
                  serviceName: appt.serviceName,
                  date: appt.date,
                  startTime: appt.startTime,
                  status: waStatus,
                })

                return (
                  <article
                    key={appt.id}
                    className="border-border bg-card flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-foreground font-semibold">
                          {appt.customerName}
                        </span>
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </div>
                      <p className="text-muted-foreground text-sm">
                        {appt.serviceName} • {appt.professionalName}
                      </p>
                      <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                        <Clock className="size-3.5" />
                        {appt.date.split('-').reverse().join('/')} às{' '}
                        {appt.startTime}–{appt.endTime} • Tel:{' '}
                        {appt.customerPhone}
                      </p>
                      {appt.notes ? (
                        <p className="text-muted-foreground text-xs italic">
                          Obs.: {appt.notes}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {appt.status === 'pending' && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            handleStatusChange(appt.id, 'confirmed')
                          }
                        >
                          <CheckCircle2 className="mr-1 size-4" />
                          Confirmar
                        </Button>
                      )}
                      {appt.status === 'confirmed' && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              handleStatusChange(appt.id, 'completed')
                            }
                          >
                            Concluir
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleStatusChange(appt.id, 'no_show')
                            }
                          >
                            Faltou
                          </Button>
                        </>
                      )}
                      {(appt.status === 'pending' ||
                        appt.status === 'confirmed') && (
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            handleStatusChange(appt.id, 'canceled')
                          }
                        >
                          <XCircle className="mr-1 size-4" />
                          Cancelar
                        </Button>
                      )}
                      {waLink && (
                        <Button type="button" size="sm" variant="outline" asChild>
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <MessageCircle className="mr-1 size-4" />
                            WhatsApp
                          </a>
                        </Button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: SERVICES */}
      {activeTab === 'services' && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateService}
            className="border-border bg-card space-y-4 rounded-2xl border p-5"
          >
            <h2 className="text-foreground font-semibold">Novo serviço</h2>
            <div>
              <label className="text-foreground mb-1 block text-xs font-medium">
                Nome *
              </label>
              <input
                type="text"
                required
                value={serviceName}
                onChange={e => setServiceName(e.target.value)}
                placeholder="Ex.: Corte Masculino"
                className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-foreground mb-1 block text-xs font-medium">
                Descrição
              </label>
              <textarea
                rows={2}
                value={serviceDesc}
                onChange={e => setServiceDesc(e.target.value)}
                placeholder="Detalhes breves do atendimento"
                className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-foreground mb-1 block text-xs font-medium">
                  Duração (min) *
                </label>
                <input
                  type="number"
                  min={15}
                  max={480}
                  step={5}
                  required
                  value={serviceDuration}
                  onChange={e => setServiceDuration(Number(e.target.value))}
                  className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-foreground mb-1 block text-xs font-medium">
                  Valor (R$)
                </label>
                <input
                  type="text"
                  value={servicePriceReais}
                  onChange={e => setServicePriceReais(e.target.value)}
                  placeholder="45,00"
                  className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
            </div>
            <Button type="submit" disabled={savingService} className="w-full">
              {savingService ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Plus className="mr-2 size-4" />
              )}
              Adicionar serviço
            </Button>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {data.services.length === 0 ? (
              <div className="border-border bg-card rounded-2xl border p-8 text-center">
                <p className="text-muted-foreground text-sm">
                  Cadastre pelo menos 1 serviço para habilitar o agendamento.
                </p>
              </div>
            ) : (
              data.services.map(service => (
                <div
                  key={service.id}
                  className="border-border bg-card flex items-center justify-between gap-4 rounded-xl border p-4"
                >
                  <div>
                    <p className="text-foreground font-semibold">
                      {service.name}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {service.durationMinutes} min
                      {typeof service.priceCents === 'number' &&
                      service.priceCents > 0
                        ? ` • ${formatCentsBRL(service.priceCents)}`
                        : ''}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Excluir serviço"
                    onClick={() => handleDeleteService(service.id)}
                  >
                    <Trash2 className="text-destructive size-4" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* TAB: PROFESSIONALS */}
      {activeTab === 'professionals' && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateProfessional}
            className="border-border bg-card space-y-4 rounded-2xl border p-5"
          >
            <h2 className="text-foreground font-semibold">
              Novo profissional / agenda
            </h2>
            <div>
              <label className="text-foreground mb-1 block text-xs font-medium">
                Nome *
              </label>
              <input
                type="text"
                required
                value={profName}
                onChange={e => setProfName(e.target.value)}
                placeholder="Ex.: João Silva"
                className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-foreground mb-1 block text-xs font-medium">
                Cargo / Especialidade
              </label>
              <input
                type="text"
                value={profRole}
                onChange={e => setProfRole(e.target.value)}
                placeholder="Ex.: Barbeiro"
                className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <p className="text-foreground text-xs font-medium">
                Horário semanal
              </p>
              {(Object.keys(DAY_LABELS) as DayOfWeekKey[]).map(dayKey => {
                const day = profSchedule[dayKey]
                const firstShift = day.shifts[0] ?? {
                  start: '09:00',
                  end: '18:00',
                }
                return (
                  <div
                    key={dayKey}
                    className="border-border flex items-center justify-between gap-2 rounded-lg border p-2 text-xs"
                  >
                    <label className="flex items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        checked={day.enabled}
                        onChange={e =>
                          setProfSchedule(prev => ({
                            ...prev,
                            [dayKey]: {
                              enabled: e.target.checked,
                              shifts:
                                prev[dayKey].shifts.length > 0
                                  ? prev[dayKey].shifts
                                  : [{ start: '09:00', end: '18:00' }],
                            },
                          }))
                        }
                      />
                      {DAY_LABELS[dayKey]}
                    </label>
                    {day.enabled && (
                      <div className="flex items-center gap-1">
                        <input
                          type="time"
                          value={firstShift.start}
                          onChange={e =>
                            setProfSchedule(prev => ({
                              ...prev,
                              [dayKey]: {
                                ...prev[dayKey],
                                shifts: [
                                  { ...firstShift, start: e.target.value },
                                  ...prev[dayKey].shifts.slice(1),
                                ],
                              },
                            }))
                          }
                          className="border-input bg-background rounded border px-1.5 py-0.5"
                        />
                        <span>–</span>
                        <input
                          type="time"
                          value={firstShift.end}
                          onChange={e =>
                            setProfSchedule(prev => ({
                              ...prev,
                              [dayKey]: {
                                ...prev[dayKey],
                                shifts: [
                                  { ...firstShift, end: e.target.value },
                                  ...prev[dayKey].shifts.slice(1),
                                ],
                              },
                            }))
                          }
                          className="border-input bg-background rounded border px-1.5 py-0.5"
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <Button type="submit" disabled={savingProf} className="w-full">
              {savingProf ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Plus className="mr-2 size-4" />
              )}
              Adicionar profissional
            </Button>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {data.professionals.length === 0 ? (
              <div className="border-border bg-card rounded-2xl border p-8 text-center">
                <p className="text-muted-foreground text-sm">
                  Cadastre pelo menos 1 profissional para liberar horários.
                </p>
              </div>
            ) : (
              data.professionals.map(prof => (
                <div
                  key={prof.id}
                  className="border-border bg-card flex items-center justify-between gap-4 rounded-xl border p-4"
                >
                  <div>
                    <p className="text-foreground font-semibold">{prof.name}</p>
                    {prof.role ? (
                      <p className="text-muted-foreground text-xs">
                        {prof.role}
                      </p>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Excluir profissional"
                    onClick={() => handleDeleteProfessional(prof.id)}
                  >
                    <Trash2 className="text-destructive size-4" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* TAB: SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveConfig}
          className="border-border bg-card max-w-2xl space-y-5 rounded-2xl border p-6"
        >
          <label className="flex items-center justify-between gap-4">
            <div>
              <p className="text-foreground font-semibold">
                Ativar agendamento online
              </p>
              <p className="text-muted-foreground text-xs">
                Exibe o botão &quot;Agendar Horário&quot; no perfil da empresa.
              </p>
            </div>
            <input
              type="checkbox"
              checked={configState.enabled}
              onChange={e =>
                setConfigState(prev => ({ ...prev, enabled: e.target.checked }))
              }
              className="size-5"
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-foreground mb-1 block text-xs font-medium">
                Modo de confirmação
              </label>
              <select
                value={configState.confirmationMode}
                disabled={!activePlan.features.autoConfirmation}
                onChange={e =>
                  setConfigState(prev => ({
                    ...prev,
                    confirmationMode: e.target.value as 'manual' | 'auto',
                  }))
                }
                className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
              >
                <option value="manual">Manual (aprovar na agenda)</option>
                <option value="auto">Automática (Plus/Pro)</option>
              </select>
            </div>

            <div>
              <label className="text-foreground mb-1 block text-xs font-medium">
                Intervalo entre atendimentos (min)
              </label>
              <input
                type="number"
                min={0}
                max={120}
                disabled={!activePlan.features.customBuffer}
                value={configState.bufferMinutes}
                onChange={e =>
                  setConfigState(prev => ({
                    ...prev,
                    bufferMinutes: Number(e.target.value),
                  }))
                }
                className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
              />
            </div>

            <div>
              <label className="text-foreground mb-1 block text-xs font-medium">
                Antecedência mínima (minutos)
              </label>
              <input
                type="number"
                min={0}
                max={10080}
                value={configState.minAdvanceMinutes}
                onChange={e =>
                  setConfigState(prev => ({
                    ...prev,
                    minAdvanceMinutes: Number(e.target.value),
                  }))
                }
                className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-foreground mb-1 block text-xs font-medium">
                Cancelamento permitido até (horas antes)
              </label>
              <input
                type="number"
                min={0}
                max={168}
                value={configState.cancellationPolicyHours}
                onChange={e =>
                  setConfigState(prev => ({
                    ...prev,
                    cancellationPolicyHours: Number(e.target.value),
                  }))
                }
                className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
          </div>

          {activePlan.features.blockedDates && (
            <div className="space-y-2">
              <label className="text-foreground block text-xs font-medium">
                Datas bloqueadas (feriados / folgas)
              </label>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={newBlockedDate}
                  onChange={e => setNewBlockedDate(e.target.value)}
                  className="border-input bg-background text-foreground rounded-lg border px-3 py-2 text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!newBlockedDate) return
                    setConfigState(prev => ({
                      ...prev,
                      blockedDates: Array.from(
                        new Set([...prev.blockedDates, newBlockedDate])
                      ).sort(),
                    }))
                    setNewBlockedDate('')
                  }}
                >
                  Bloquear data
                </Button>
              </div>
              {configState.blockedDates.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {configState.blockedDates.map(d => (
                    <Badge key={d} variant="secondary" className="gap-1">
                      {d.split('-').reverse().join('/')}
                      <button
                        type="button"
                        onClick={() =>
                          setConfigState(prev => ({
                            ...prev,
                            blockedDates: prev.blockedDates.filter(
                              item => item !== d
                            ),
                          }))
                        }
                        aria-label={`Remover ${d}`}
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}

          {activePlan.features.customWhatsappMessage && (
            <div>
              <label className="text-foreground mb-1 block text-xs font-medium">
                Mensagem personalizada do WhatsApp (Pro)
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={configState.customWhatsappMessage}
                onChange={e =>
                  setConfigState(prev => ({
                    ...prev,
                    customWhatsappMessage: e.target.value,
                  }))
                }
                placeholder="Variáveis: {empresa}, {servico}, {profissional}, {data}, {horario}, {cliente}"
                className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
          )}

          <Button type="submit" disabled={savingConfig}>
            {savingConfig && <Loader2 className="mr-2 size-4 animate-spin" />}
            Salvar configurações
          </Button>
        </form>
      )}

      {/* TAB: PLANS */}
      {activeTab === 'plans' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {plansList.map(plan => {
              const isCurrent = activePlan.key === plan.key
              return (
                <div
                  key={plan.key}
                  className={`border-border bg-card flex flex-col justify-between rounded-2xl border p-6 ${
                    plan.popular ? 'border-primary ring-primary/20 ring-2' : ''
                  }`}
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="text-foreground text-lg font-bold">
                        {plan.title}
                      </h3>
                      {plan.tag ? <Badge>{plan.tag}</Badge> : null}
                    </div>
                    <p className="text-muted-foreground text-sm">
                      {plan.description}
                    </p>
                    <p className="text-foreground mt-4 text-3xl font-black">
                      {plan.priceCents === 0
                        ? 'Grátis'
                        : formatCentsBRL(plan.priceCents)}
                      {plan.priceCents > 0 && (
                        <span className="text-muted-foreground text-sm font-normal">
                          /ano
                        </span>
                      )}
                    </p>

                    <ul className="text-muted-foreground mt-5 space-y-2 text-sm">
                      <li className="flex items-center gap-2">
                        <Check className="text-primary size-4 shrink-0" />
                        Profissionais:{' '}
                        <strong className="text-foreground">
                          {formatPlanLimit(plan.limits.maxProfessionals)}
                        </strong>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="text-primary size-4 shrink-0" />
                        Serviços:{' '}
                        <strong className="text-foreground">
                          {formatPlanLimit(plan.limits.maxServices)}
                        </strong>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="text-primary size-4 shrink-0" />
                        Agendamentos/mês:{' '}
                        <strong className="text-foreground">
                          {formatPlanLimit(plan.limits.maxMonthlyAppointments)}
                        </strong>
                      </li>
                      {plan.features.autoConfirmation && (
                        <li className="flex items-center gap-2">
                          <Check className="text-primary size-4 shrink-0" />
                          Confirmação automática ou manual
                        </li>
                      )}
                      {plan.features.blockedDates && (
                        <li className="flex items-center gap-2">
                          <Check className="text-primary size-4 shrink-0" />
                          Bloqueio de datas e feriados
                        </li>
                      )}
                      {plan.features.customBuffer && (
                        <li className="flex items-center gap-2">
                          <Check className="text-primary size-4 shrink-0" />
                          Intervalo entre atendimentos
                        </li>
                      )}
                      {plan.features.multipleShiftsPerDay && (
                        <li className="flex items-center gap-2">
                          <Check className="text-primary size-4 shrink-0" />
                          Múltiplos turnos por dia
                        </li>
                      )}
                      {plan.features.customWhatsappMessage && (
                        <li className="flex items-center gap-2">
                          <Check className="text-primary size-4 shrink-0" />
                          Mensagem personalizada WhatsApp
                        </li>
                      )}
                      {plan.features.analytics && (
                        <li className="flex items-center gap-2">
                          <Check className="text-primary size-4 shrink-0" />
                          Métricas de comparecimento
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="mt-6">
                    {isCurrent ? (
                      <Button disabled variant="secondary" className="w-full">
                        Plano Atual
                      </Button>
                    ) : plan.key === 'free' ? (
                      <Button disabled variant="outline" className="w-full">
                        Incluído por padrão
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        className="w-full"
                        onClick={() => {
                          if (plan.key === 'plus' || plan.key === 'pro') {
                            setCheckoutPlan(plan.key)
                          }
                        }}
                      >
                        <Sparkles className="mr-2 size-4" />
                        Assinar {plan.title}
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {checkoutPlan && (
            <form
              onSubmit={handleStartCheckout}
              className="border-primary/40 bg-card max-w-2xl space-y-4 rounded-2xl border p-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-foreground font-bold">
                  Dados de cobrança — Plano {data.plansMap[checkoutPlan].title} (
                  {formatCentsBRL(data.plansMap[checkoutPlan].priceCents)}/ano)
                </h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setCheckoutPlan(null)}
                >
                  Fechar
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="Nome completo / Razão social"
                  value={billingForm.userName}
                  onChange={e =>
                    setBillingForm(p => ({ ...p, userName: e.target.value }))
                  }
                  className="border-input bg-background rounded-lg border px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="CPF ou CNPJ"
                  value={billingForm.cpfCnpj}
                  onChange={e =>
                    setBillingForm(p => ({ ...p, cpfCnpj: e.target.value }))
                  }
                  className="border-input bg-background rounded-lg border px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Telefone / WhatsApp"
                  value={billingForm.phone}
                  onChange={e =>
                    setBillingForm(p => ({ ...p, phone: e.target.value }))
                  }
                  className="border-input bg-background rounded-lg border px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="CEP"
                  value={billingForm.postalCode}
                  onChange={e =>
                    setBillingForm(p => ({ ...p, postalCode: e.target.value }))
                  }
                  className="border-input bg-background rounded-lg border px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Endereço"
                  value={billingForm.address}
                  onChange={e =>
                    setBillingForm(p => ({ ...p, address: e.target.value }))
                  }
                  className="border-input bg-background rounded-lg border px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Número"
                  value={billingForm.addressNumber}
                  onChange={e =>
                    setBillingForm(p => ({
                      ...p,
                      addressNumber: e.target.value,
                    }))
                  }
                  className="border-input bg-background rounded-lg border px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Bairro"
                  value={billingForm.province}
                  onChange={e =>
                    setBillingForm(p => ({ ...p, province: e.target.value }))
                  }
                  className="border-input bg-background rounded-lg border px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Cidade"
                  value={billingForm.city}
                  onChange={e =>
                    setBillingForm(p => ({ ...p, city: e.target.value }))
                  }
                  className="border-input bg-background rounded-lg border px-3 py-2 text-sm"
                />
              </div>
              <Button type="submit" disabled={startingCheckout}>
                {startingCheckout && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Ir para pagamento seguro (Asaas)
              </Button>
            </form>
          )}
        </section>
      )}
    </div>
  )
}
