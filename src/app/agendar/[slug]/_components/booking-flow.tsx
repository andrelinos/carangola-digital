'use client'

import {
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  MessageCircle,
  User,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import type {
  PublicAppointmentView,
  PublicSchedulingData,
  SchedulingProfessional,
  SchedulingService,
} from '@/_types/scheduling'
import {
  createPublicAppointmentAction,
  getAvailableSlotsAction,
} from '@/actions/scheduling/appointments'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatCentsBRL } from '@/configs/plans-scheduling'

interface BookingFlowProps {
  data: PublicSchedulingData
}

function getTodayLocalDate(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getMaxLocalDate(maxAdvanceDays: number): string {
  const maxDate = new Date()
  maxDate.setDate(maxDate.getDate() + maxAdvanceDays)
  const year = maxDate.getFullYear()
  const month = String(maxDate.getMonth() + 1).padStart(2, '0')
  const day = String(maxDate.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDatePtBr(date: string): string {
  const [year, month, day] = date.split('-')
  return year && month && day ? `${day}/${month}/${year}` : date
}

export function BookingFlow({ data }: BookingFlowProps) {
  const [selectedService, setSelectedService] =
    useState<SchedulingService | null>(null)
  const [selectedProfessional, setSelectedProfessional] =
    useState<SchedulingProfessional | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>(getTodayLocalDate())
  const [selectedTime, setSelectedTime] = useState<string>('')
  const [slots, setSlots] = useState<string[]>([])
  const [loadingSlots, setLoadingSlots] = useState(false)

  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [website, setWebsite] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [confirmedResult, setConfirmedResult] = useState<{
    appointment: PublicAppointmentView
    manageToken: string
    whatsappUrl: string | null
  } | null>(null)

  const availableProfessionals = useMemo(() => {
    if (!selectedService) return data.professionals
    return data.professionals.filter(
      prof =>
        prof.serviceIds.length === 0 ||
        prof.serviceIds.includes(selectedService.id)
    )
  }, [data.professionals, selectedService])

  useEffect(() => {
    if (
      selectedProfessional &&
      !availableProfessionals.some(p => p.id === selectedProfessional.id)
    ) {
      setSelectedProfessional(null)
      setSelectedTime('')
      setSlots([])
    }
  }, [availableProfessionals, selectedProfessional])

  useEffect(() => {
    if (!selectedService || !selectedProfessional || !selectedDate) {
      return
    }

    let cancelled = false
    setLoadingSlots(true)
    setSelectedTime('')

    getAvailableSlotsAction({
      slug: data.slug,
      serviceId: selectedService.id,
      professionalId: selectedProfessional.id,
      date: selectedDate,
    })
      .then(res => {
        if (cancelled) return
        if (res.success) {
          setSlots(res.slots)
        } else {
          setSlots([])
          toast.error(res.error)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSlots([])
          toast.error('Erro ao buscar horários disponíveis')
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false)
      })

    return () => {
      cancelled = true
    }
  }, [data.slug, selectedService, selectedProfessional, selectedDate])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!selectedService || !selectedProfessional || !selectedTime) {
      toast.error('Selecione serviço, profissional e horário')
      return
    }

    setSubmitting(true)
    try {
      const res = await createPublicAppointmentAction({
        slug: data.slug,
        serviceId: selectedService.id,
        professionalId: selectedProfessional.id,
        date: selectedDate,
        startTime: selectedTime,
        customerName,
        customerPhone,
        customerEmail,
        notes,
        website,
      })

      if (!res.success) {
        toast.error(res.error)
        return
      }

      setConfirmedResult({
        appointment: res.appointment,
        manageToken: res.manageToken,
        whatsappUrl: res.whatsappUrl,
      })
      toast.success('Agendamento realizado com sucesso!')
    } catch {
      toast.error('Erro ao concluir agendamento')
    } finally {
      setSubmitting(false)
    }
  }

  if (confirmedResult) {
    const managePath = `/agendar/${data.slug}/gerenciar/${confirmedResult.manageToken}`
    const fullManageUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${managePath}`
        : managePath

    return (
      <section className="border-border bg-card rounded-2xl border p-6 shadow-xs">
        <div className="flex flex-col items-center text-center">
          <div className="bg-primary/10 text-primary mb-4 flex size-14 items-center justify-center rounded-full">
            <CheckCircle2 className="size-8" />
          </div>
          <Badge variant="secondary" className="mb-2">
            {confirmedResult.appointment.status === 'confirmed'
              ? 'Confirmado automaticamente'
              : 'Aguardando confirmação do estabelecimento'}
          </Badge>
          <h2 className="text-foreground text-2xl font-bold">
            Agendamento registrado!
          </h2>
          <p className="text-muted-foreground mt-1 max-w-md text-sm">
            Guarde o link de gerenciamento abaixo caso precise consultar ou
            cancelar este horário.
          </p>
        </div>

        <dl className="border-border bg-muted/40 mt-6 grid grid-cols-1 gap-3 rounded-xl border p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground text-xs">Serviço</dt>
            <dd className="text-foreground font-semibold">
              {confirmedResult.appointment.serviceName}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">Profissional</dt>
            <dd className="text-foreground font-semibold">
              {confirmedResult.appointment.professionalName}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">Data</dt>
            <dd className="text-foreground font-semibold">
              {formatDatePtBr(confirmedResult.appointment.date)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">Horário</dt>
            <dd className="text-foreground font-semibold">
              {confirmedResult.appointment.startTime} às{' '}
              {confirmedResult.appointment.endTime}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {confirmedResult.whatsappUrl && (
            <Button asChild className="flex-1" size="lg">
              <a
                href={confirmedResult.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="mr-2 size-4" />
                Avisar pelo WhatsApp
              </a>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => {
              navigator.clipboard.writeText(fullManageUrl)
              toast.success('Link de gerenciamento copiado!')
            }}
          >
            <Copy className="mr-2 size-4" />
            Copiar link
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link href={managePath}>
              <ExternalLink className="mr-2 size-4" />
              Gerenciar
            </Link>
          </Button>
        </div>
      </section>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Step 1: Service */}
      <section className="border-border bg-card rounded-2xl border p-5 shadow-xs">
        <h2 className="text-foreground mb-4 text-base font-semibold">
          1. Escolha o serviço
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {data.services.map(service => {
            const active = selectedService?.id === service.id
            return (
              <button
                key={service.id}
                type="button"
                onClick={() => setSelectedService(service)}
                className={`rounded-xl border p-4 text-left transition-all ${
                  active
                    ? 'border-primary bg-primary/5 ring-primary/20 ring-2'
                    : 'border-border bg-background hover:border-primary/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-foreground font-semibold">
                    {service.name}
                  </span>
                  {typeof service.priceCents === 'number' &&
                  service.priceCents > 0 ? (
                    <Badge variant="secondary">
                      {formatCentsBRL(service.priceCents)}
                    </Badge>
                  ) : null}
                </div>
                {service.description ? (
                  <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
                    {service.description}
                  </p>
                ) : null}
                <div className="text-muted-foreground mt-2 flex items-center gap-1 text-xs">
                  <Clock className="size-3.5" />
                  <span>{service.durationMinutes} min</span>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Step 2: Professional */}
      {selectedService && (
        <section className="border-border bg-card rounded-2xl border p-5 shadow-xs">
          <h2 className="text-foreground mb-4 text-base font-semibold">
            2. Escolha o profissional
          </h2>
          {availableProfessionals.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Nenhum profissional disponível para este serviço.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {availableProfessionals.map(prof => {
                const active = selectedProfessional?.id === prof.id
                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => setSelectedProfessional(prof)}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                      active
                        ? 'border-primary bg-primary/5 ring-primary/20 ring-2'
                        : 'border-border bg-background hover:border-primary/40'
                    }`}
                  >
                    <div className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-full">
                      <User className="size-5" />
                    </div>
                    <div>
                      <p className="text-foreground font-semibold">
                        {prof.name}
                      </p>
                      {prof.role ? (
                        <p className="text-muted-foreground text-xs">
                          {prof.role}
                        </p>
                      ) : null}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* Step 3: Date & Time */}
      {selectedService && selectedProfessional && (
        <section className="border-border bg-card rounded-2xl border p-5 shadow-xs">
          <h2 className="text-foreground mb-4 text-base font-semibold">
            3. Escolha a data e o horário
          </h2>

          <div className="mb-4 max-w-xs">
            <label
              htmlFor="booking-date"
              className="text-foreground mb-1.5 flex items-center gap-1.5 text-sm font-medium"
            >
              <Calendar className="size-4" />
              Data
            </label>
            <input
              id="booking-date"
              type="date"
              value={selectedDate}
              min={getTodayLocalDate()}
              max={getMaxLocalDate(data.maxAdvanceDays)}
              onChange={e => setSelectedDate(e.target.value)}
              className="border-input bg-background text-foreground focus:ring-ring w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:outline-none"
              required
            />
          </div>

          {loadingSlots ? (
            <div className="text-muted-foreground flex items-center gap-2 py-4 text-sm">
              <Loader2 className="size-4 animate-spin" />
              Buscando horários disponíveis...
            </div>
          ) : slots.length === 0 ? (
            <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
              Nenhum horário disponível para esta data. Experimente escolher
              outro dia.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {slots.map(slot => {
                const active = selectedTime === slot
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedTime(slot)}
                    className={`rounded-lg border px-3 py-2 text-center text-sm font-medium transition-all ${
                      active
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-background text-foreground hover:border-primary/50'
                    }`}
                  >
                    {slot}
                  </button>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* Step 4: Customer Info */}
      {selectedService && selectedProfessional && selectedTime && (
        <section className="border-border bg-card rounded-2xl border p-5 shadow-xs">
          <h2 className="text-foreground mb-4 text-base font-semibold">
            4. Seus dados para contato
          </h2>

          {/* Hidden honeypot field */}
          <input
            type="text"
            name="website"
            value={website}
            onChange={e => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="customer-name"
                className="text-foreground mb-1.5 block text-sm font-medium"
              >
                Nome completo *
              </label>
              <input
                id="customer-name"
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                placeholder="Seu nome"
                className="border-input bg-background text-foreground focus:ring-ring w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="customer-phone"
                className="text-foreground mb-1.5 block text-sm font-medium"
              >
                WhatsApp / Telefone *
              </label>
              <input
                id="customer-phone"
                type="tel"
                required
                value={customerPhone}
                onChange={e => setCustomerPhone(e.target.value)}
                placeholder="(32) 99999-9999"
                className="border-input bg-background text-foreground focus:ring-ring w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="customer-email"
                className="text-foreground mb-1.5 block text-sm font-medium"
              >
                E-mail (opcional)
              </label>
              <input
                id="customer-email"
                type="email"
                value={customerEmail}
                onChange={e => setCustomerEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="border-input bg-background text-foreground focus:ring-ring w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="customer-notes"
                className="text-foreground mb-1.5 block text-sm font-medium"
              >
                Observações (opcional)
              </label>
              <textarea
                id="customer-notes"
                rows={3}
                maxLength={300}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Alguma informação importante para o atendimento?"
                className="border-input bg-background text-foreground focus:ring-ring w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:outline-none"
              />
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="mt-6 w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Confirmando horário...
              </>
            ) : (
              'Confirmar Agendamento'
            )}
          </Button>
        </section>
      )}
    </form>
  )
}
