'use client'

import { Loader2, RotateCcw, Save, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import type {
  SchedulingPlanFeatures,
  SchedulingPlanKey,
  SchedulingPlansMap,
} from '@/_types/scheduling'
import {
  resetAdminSchedulingPlansAction,
  updateAdminSchedulingPlansAction,
} from '@/actions/scheduling/admin-plans'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SCHEDULING_PLAN_KEYS } from '@/configs/plans-scheduling'

const FEATURE_LABELS: Record<keyof SchedulingPlanFeatures, string> = {
  autoConfirmation: 'Confirmação automática ou manual',
  blockedDates: 'Bloqueio de datas e feriados',
  customBuffer: 'Intervalo entre atendimentos',
  multipleShiftsPerDay: 'Múltiplos turnos por dia',
  customWhatsappMessage: 'Mensagem personalizada WhatsApp',
  analytics: 'Métricas de comparecimento',
  onlineBadge: 'Selo Agendamento Online',
}

interface Props {
  initialPlans: SchedulingPlansMap
}

export function AdminPlansEditor({ initialPlans }: Props) {
  const [plans, setPlans] = useState<SchedulingPlansMap>(initialPlans)
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)

  function updatePlanField<
    K extends keyof SchedulingPlansMap[SchedulingPlanKey],
  >(
    key: SchedulingPlanKey,
    field: K,
    value: SchedulingPlansMap[SchedulingPlanKey][K]
  ) {
    setPlans(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value,
      },
    }))
  }

  function updateLimit(
    key: SchedulingPlanKey,
    field: keyof SchedulingPlansMap[SchedulingPlanKey]['limits'],
    value: number
  ) {
    setPlans(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        limits: {
          ...prev[key].limits,
          [field]: value,
        },
      },
    }))
  }

  function updateFeature(
    key: SchedulingPlanKey,
    field: keyof SchedulingPlanFeatures,
    value: boolean
  ) {
    setPlans(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        features: {
          ...prev[key].features,
          [field]: value,
        },
      },
    }))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await updateAdminSchedulingPlansAction(plans)
      if (!res.success) {
        toast.error(res.error)
        return
      }
      setPlans(res.plans)
      toast.success('Planos de agendamento atualizados com sucesso!')
    } finally {
      setSaving(false)
    }
  }

  async function handleReset() {
    setResetting(true)
    try {
      const res = await resetAdminSchedulingPlansAction()
      if (!res.success) {
        toast.error(res.error)
        return
      }
      setPlans(res.plans)
      toast.success('Planos restaurados para os valores padrão.')
    } finally {
      setResetting(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <header className="border-border bg-card flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-primary size-5" />
            <h1 className="text-foreground text-2xl font-bold">
              Planos de Agendamento (Admin)
            </h1>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            Configure valores, limites (-1 = ilimitado) e recursos de cada plano
            em tempo real.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={resetting || saving}
            onClick={handleReset}
          >
            {resetting ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <RotateCcw className="mr-2 size-4" />
            )}
            Restaurar padrões
          </Button>
          <Button type="submit" disabled={saving || resetting}>
            {saving ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <Save className="mr-2 size-4" />
            )}
            Salvar planos
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {SCHEDULING_PLAN_KEYS.map(key => {
          const plan = plans[key]
          return (
            <section
              key={key}
              className="border-border bg-card space-y-4 rounded-2xl border p-5"
            >
              <div className="flex items-center justify-between">
                <Badge variant="secondary">{key.toUpperCase()}</Badge>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={plan.popular}
                    onChange={e =>
                      updatePlanField(key, 'popular', e.target.checked)
                    }
                  />
                  Destaque
                </label>
              </div>

              <div>
                <label className="text-foreground mb-1 block text-xs font-medium">
                  Nome do plano
                </label>
                <input
                  type="text"
                  required
                  value={plan.title}
                  onChange={e => updatePlanField(key, 'title', e.target.value)}
                  className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-foreground mb-1 block text-xs font-medium">
                  Descrição
                </label>
                <textarea
                  rows={2}
                  required
                  value={plan.description}
                  onChange={e =>
                    updatePlanField(key, 'description', e.target.value)
                  }
                  className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-foreground mb-1 block text-xs font-medium">
                    Preço (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    disabled={key === 'free'}
                    value={(plan.priceCents / 100).toFixed(2)}
                    onChange={e =>
                      updatePlanField(
                        key,
                        'priceCents',
                        Math.max(0, Math.round(Number(e.target.value) * 100))
                      )
                    }
                    className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-foreground mb-1 block text-xs font-medium">
                    Ciclo (meses)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={36}
                    disabled={key === 'free'}
                    value={plan.durationMonths}
                    onChange={e =>
                      updatePlanField(
                        key,
                        'durationMonths',
                        Number(e.target.value)
                      )
                    }
                    className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="border-border space-y-2 border-t pt-3">
                <p className="text-foreground text-xs font-semibold">
                  Limites (-1 = ilimitado)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-muted-foreground mb-1 block text-[11px]">
                      Profissionais
                    </label>
                    <input
                      type="number"
                      min={-1}
                      value={plan.limits.maxProfessionals}
                      onChange={e =>
                        updateLimit(
                          key,
                          'maxProfessionals',
                          Number(e.target.value)
                        )
                      }
                      className="border-input bg-background text-foreground w-full rounded-lg border px-2 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground mb-1 block text-[11px]">
                      Serviços
                    </label>
                    <input
                      type="number"
                      min={-1}
                      value={plan.limits.maxServices}
                      onChange={e =>
                        updateLimit(key, 'maxServices', Number(e.target.value))
                      }
                      className="border-input bg-background text-foreground w-full rounded-lg border px-2 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground mb-1 block text-[11px]">
                      Agend./mês
                    </label>
                    <input
                      type="number"
                      min={-1}
                      value={plan.limits.maxMonthlyAppointments}
                      onChange={e =>
                        updateLimit(
                          key,
                          'maxMonthlyAppointments',
                          Number(e.target.value)
                        )
                      }
                      className="border-input bg-background text-foreground w-full rounded-lg border px-2 py-1.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="border-border space-y-2 border-t pt-3">
                <p className="text-foreground text-xs font-semibold">
                  Recursos liberados
                </p>
                {(
                  Object.keys(FEATURE_LABELS) as Array<
                    keyof SchedulingPlanFeatures
                  >
                ).map(feat => (
                  <label
                    key={feat}
                    className="text-muted-foreground flex items-center gap-2 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={plan.features[feat]}
                      onChange={e => updateFeature(key, feat, e.target.checked)}
                    />
                    {FEATURE_LABELS[feat]}
                  </label>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </form>
  )
}
