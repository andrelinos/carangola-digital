'use client'

import { Calendar, Clock, Loader2, MessageCircle, User, XCircle } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import type { PublicAppointmentView } from '@/_types/scheduling'
import { cancelAppointmentByTokenAction } from '@/actions/scheduling/appointments'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { buildWhatsAppBookingLink } from '@/lib/scheduling/whatsapp'

interface ManageAppointmentClientProps {
  slug: string
  token: string
  initialAppointment: PublicAppointmentView
  businessName: string
  businessPhone?: string
  cancellationPolicyHours: number
}

const STATUS_LABELS: Record<PublicAppointmentView['status'], string> = {
  pending: 'Aguardando confirmação',
  confirmed: 'Confirmado',
  canceled: 'Cancelado',
  completed: 'Concluído',
  no_show: 'Não compareceu',
}

export function ManageAppointmentClient({
  slug,
  token,
  initialAppointment,
  businessName,
  businessPhone,
  cancellationPolicyHours,
}: ManageAppointmentClientProps) {
  const [appointment, setAppointment] = useState(initialAppointment)
  const [canceling, setCanceling] = useState(false)

  const [year, month, day] = appointment.date.split('-')
  const formattedDate =
    year && month && day ? `${day}/${month}/${year}` : appointment.date

  const whatsappUrl = businessPhone
    ? buildWhatsAppBookingLink({
        phone: businessPhone,
        businessName,
        serviceName: appointment.serviceName,
        professionalName: appointment.professionalName,
        date: appointment.date,
        startTime: appointment.startTime,
        customerName: appointment.customerName,
      })
    : null

  const canCancel =
    appointment.status === 'pending' || appointment.status === 'confirmed'

  async function handleCancel() {
    setCanceling(true)
    try {
      const res = await cancelAppointmentByTokenAction({ slug, token })
      if (!res.success) {
        toast.error(res.error)
        return
      }
      setAppointment(prev => ({ ...prev, status: 'canceled' }))
      toast.success('Agendamento cancelado com sucesso.')
    } catch {
      toast.error('Erro ao cancelar agendamento')
    } finally {
      setCanceling(false)
    }
  }

  return (
    <section className="border-border bg-card rounded-2xl border p-6 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-foreground text-xl font-bold">{businessName}</h1>
        <Badge
          variant={
            appointment.status === 'canceled' ? 'destructive' : 'secondary'
          }
        >
          {STATUS_LABELS[appointment.status]}
        </Badge>
      </div>

      <dl className="border-border bg-muted/40 grid grid-cols-1 gap-4 rounded-xl border p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground text-xs">Serviço</dt>
          <dd className="text-foreground font-semibold">
            {appointment.serviceName}
          </dd>
        </div>
        <div className="flex items-start gap-2">
          <User className="text-muted-foreground mt-0.5 size-4" />
          <div>
            <dt className="text-muted-foreground text-xs">Profissional</dt>
            <dd className="text-foreground font-semibold">
              {appointment.professionalName}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Calendar className="text-muted-foreground mt-0.5 size-4" />
          <div>
            <dt className="text-muted-foreground text-xs">Data</dt>
            <dd className="text-foreground font-semibold">{formattedDate}</dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Clock className="text-muted-foreground mt-0.5 size-4" />
          <div>
            <dt className="text-muted-foreground text-xs">Horário</dt>
            <dd className="text-foreground font-semibold">
              {appointment.startTime} às {appointment.endTime}
            </dd>
          </div>
        </div>
      </dl>

      <p className="text-muted-foreground mt-4 text-xs">
        Cancelamentos online são permitidos com até {cancellationPolicyHours}h
        de antecedência.
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {whatsappUrl && (
          <Button asChild className="flex-1">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="mr-2 size-4" />
              Falar no WhatsApp
            </a>
          </Button>
        )}
        {canCancel && (
          <Button
            type="button"
            variant="destructive"
            disabled={canceling}
            onClick={handleCancel}
          >
            {canceling ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <XCircle className="mr-2 size-4" />
            )}
            Cancelar Agendamento
          </Button>
        )}
      </div>
    </section>
  )
}
