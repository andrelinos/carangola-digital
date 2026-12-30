import { ArrowRight, CalendarClock, Check } from 'lucide-react'
import Link from 'next/link'
import type { SchedulingPlansMap } from '@/_types/scheduling'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  formatCentsBRL,
  formatPlanLimit,
  getSchedulingPlanList,
} from '@/configs/plans-scheduling'

interface SchedulingSpotlightProps {
  plansMap: SchedulingPlansMap
}

export function SchedulingSpotlight({ plansMap }: SchedulingSpotlightProps) {
  const plans = getSchedulingPlanList(plansMap)

  return (
    <section
      id="agendamento"
      className="border-border/60 bg-secondary/35 border-y py-16 md:py-20"
    >
      <div className="container mx-auto max-w-6xl px-4">
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <div className="bg-primary/10 text-primary mb-3 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold">
            <CalendarClock className="size-3.5" />
            Sistema de Agendamento Online
          </div>
          <h2 className="text-foreground text-3xl font-bold tracking-tight md:text-4xl">
            Sua agenda organizada, profissional e aberta 24 horas
          </h2>
          <p className="text-muted-foreground mt-3 text-base leading-relaxed">
            Ideal para barbearias, salões, clínicas, oficinas e prestadores de
            serviço. Ative no painel da sua empresa e compartilhe seu link
            exclusivo com seus clientes.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {plans.map(plan => (
            <article
              key={plan.key}
              className={`border-border bg-card flex flex-col justify-between rounded-2xl border p-6 shadow-xs transition-all hover:shadow-md ${
                plan.popular ? 'border-primary ring-primary/15 ring-2' : ''
              }`}
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-card-foreground text-xl font-bold">
                    {plan.title}
                  </h3>
                  {plan.tag ? (
                    <Badge variant={plan.popular ? 'default' : 'secondary'}>
                      {plan.tag}
                    </Badge>
                  ) : null}
                </div>

                <p className="text-muted-foreground text-sm">
                  {plan.description}
                </p>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-foreground text-3xl font-extrabold tracking-tight">
                    {plan.priceCents === 0
                      ? 'Grátis'
                      : formatCentsBRL(plan.priceCents)}
                  </span>
                  {plan.priceCents > 0 && (
                    <span className="text-muted-foreground text-sm">/ano</span>
                  )}
                </div>

                <ul className="text-muted-foreground mt-6 space-y-2.5 text-sm">
                  <li className="flex items-center gap-2">
                    <Check className="text-primary size-4 shrink-0" />
                    <span>
                      Profissionais / agendas:{' '}
                      <strong className="text-foreground">
                        {formatPlanLimit(plan.limits.maxProfessionals)}
                      </strong>
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="text-primary size-4 shrink-0" />
                    <span>
                      Serviços agendáveis:{' '}
                      <strong className="text-foreground">
                        {formatPlanLimit(plan.limits.maxServices)}
                      </strong>
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="text-primary size-4 shrink-0" />
                    <span>
                      Agendamentos por mês:{' '}
                      <strong className="text-foreground">
                        {formatPlanLimit(plan.limits.maxMonthlyAppointments)}
                      </strong>
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="text-primary size-4 shrink-0" />
                    <span>Link próprio + aviso pelo WhatsApp</span>
                  </li>
                  {plan.features.autoConfirmation && (
                    <li className="flex items-center gap-2">
                      <Check className="text-primary size-4 shrink-0" />
                      <span>Confirmação automática ou manual</span>
                    </li>
                  )}
                  {plan.features.blockedDates && (
                    <li className="flex items-center gap-2">
                      <Check className="text-primary size-4 shrink-0" />
                      <span>Bloqueio de feriados e intervalos</span>
                    </li>
                  )}
                  {plan.features.multipleShiftsPerDay && (
                    <li className="flex items-center gap-2">
                      <Check className="text-primary size-4 shrink-0" />
                      <span>Múltiplos turnos por dia e métricas</span>
                    </li>
                  )}
                </ul>
              </div>

              <div className="mt-7">
                <Button
                  asChild
                  variant={plan.popular ? 'default' : 'outline'}
                  className="w-full"
                >
                  <Link href="/dashboard/agendamento">
                    {plan.priceCents === 0
                      ? 'Ativar plano gratuito'
                      : `Escolher ${plan.title}`}
                    <ArrowRight className="ml-2 size-4" />
                  </Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
