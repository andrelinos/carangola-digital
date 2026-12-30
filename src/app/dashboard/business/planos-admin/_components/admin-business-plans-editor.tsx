'use client'

import { Loader2, RotateCcw, Save, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  resetAdminBusinessPlansAction,
  updateAdminBusinessPlansAction,
} from '@/actions/business/admin-plans'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { PlanTypeProps } from '@/configs/plans-business'
import {
  BUSINESS_PLAN_KEYS,
  type BusinessPlanDefinition,
  type BusinessPlansMap,
} from '@/configs/plans-business-schema'

const PREMIUM_FEATURE_LABELS: Record<
  keyof BusinessPlanDefinition['premiumFeatures'],
  string
> = {
  prioritySearch: 'Topo das buscas (Priority Search)',
  verifiedBadge: 'Selo Empresa Verificada',
  hideCompetitors: 'Ocultar sugestões de concorrentes',
  stickyCta: 'Botão WhatsApp fixo no mobile',
  analytics: 'Painel de métricas e cliques',
}

interface Props {
  initialPlans: BusinessPlansMap
}

export function AdminBusinessPlansEditor({ initialPlans }: Props) {
  const [plans, setPlans] = useState<BusinessPlansMap>(initialPlans)
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)

  function updateField<K extends keyof BusinessPlanDefinition>(
    key: PlanTypeProps,
    field: K,
    value: BusinessPlanDefinition[K]
  ) {
    setPlans(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value,
      },
    }))
  }

  function updatePremiumFeature(
    key: PlanTypeProps,
    feature: keyof BusinessPlanDefinition['premiumFeatures'],
    value: boolean
  ) {
    setPlans(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        premiumFeatures: {
          ...prev[key].premiumFeatures,
          [feature]: value,
        },
      },
    }))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await updateAdminBusinessPlansAction(plans)
      if (!res.success) {
        toast.error(res.error)
        return
      }
      setPlans(res.plans)
      toast.success('Planos empresariais atualizados com sucesso!')
    } finally {
      setSaving(false)
    }
  }

  async function handleReset() {
    setResetting(true)
    try {
      const res = await resetAdminBusinessPlansAction()
      if (!res.success) {
        toast.error(res.error)
        return
      }
      setPlans(res.plans)
      toast.success('Planos empresariais restaurados para os padrões.')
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
              Planos Empresariais (Admin)
            </h1>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            Configure valores, limites (-1 = ilimitado) e recursos de cada plano
            do guia comercial em tempo real.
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {BUSINESS_PLAN_KEYS.map(key => {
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
                      updateField(key, 'popular', e.target.checked)
                    }
                  />
                  Destaque (Popular)
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-foreground mb-1 block text-xs font-medium">
                    Nome do plano
                  </label>
                  <input
                    type="text"
                    required
                    value={plan.title}
                    onChange={e => updateField(key, 'title', e.target.value)}
                    className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-foreground mb-1 block text-xs font-medium">
                    Tag (opcional)
                  </label>
                  <input
                    type="text"
                    maxLength={30}
                    value={plan.tag ?? ''}
                    onChange={e =>
                      updateField(key, 'tag', e.target.value || undefined)
                    }
                    placeholder="Ex.: MAIS VANTAJOSO"
                    className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
                  />
                </div>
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
                    updateField(key, 'description', e.target.value)
                  }
                  className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-foreground mb-1 block text-xs font-medium">
                    Preço (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    disabled={key === 'free'}
                    value={(plan.price / 100).toFixed(2)}
                    onChange={e =>
                      updateField(
                        key,
                        'price',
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
                      updateField(key, 'durationMonths', Number(e.target.value))
                    }
                    className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-foreground mb-1 block text-xs font-medium">
                    Frequência
                  </label>
                  <input
                    type="text"
                    required
                    value={plan.frequency}
                    onChange={e =>
                      updateField(key, 'frequency', e.target.value)
                    }
                    className="border-input bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="border-border space-y-2 border-t pt-3">
                <p className="text-foreground text-xs font-semibold">
                  Limites (-1 = ilimitado)
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <div>
                    <label className="text-muted-foreground mb-1 block text-[11px]">
                      Telefones
                    </label>
                    <input
                      type="number"
                      min={-1}
                      value={plan.businessPhones.quantity}
                      onChange={e =>
                        updateField(key, 'businessPhones', {
                          quantity: Number(e.target.value),
                        })
                      }
                      className="border-input bg-background text-foreground w-full rounded-lg border px-2 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground mb-1 block text-[11px]">
                      Endereços
                    </label>
                    <input
                      type="number"
                      min={-1}
                      value={plan.addresses.quantity}
                      onChange={e =>
                        updateField(key, 'addresses', {
                          quantity: Number(e.target.value),
                        })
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
                      value={plan.serviceListings.quantity}
                      onChange={e =>
                        updateField(key, 'serviceListings', {
                          quantity: Number(e.target.value),
                        })
                      }
                      className="border-input bg-background text-foreground w-full rounded-lg border px-2 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground mb-1 block text-[11px]">
                      Fotos galeria
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={plan.imageGallery.limit}
                      onChange={e => {
                        const limit = Math.max(0, Number(e.target.value))
                        updateField(key, 'imageGallery', {
                          enabled: limit > 0,
                          limit,
                        })
                      }}
                      className="border-input bg-background text-foreground w-full rounded-lg border px-2 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground mb-1 block text-[11px]">
                      Destaques mapa
                    </label>
                    <input
                      type="number"
                      min={-1}
                      value={plan.mapHighlights.limit}
                      onChange={e =>
                        updateField(key, 'mapHighlights', {
                          limit: Number(e.target.value),
                        })
                      }
                      className="border-input bg-background text-foreground w-full rounded-lg border px-2 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground mb-1 block text-[11px]">
                      Destaques imóveis
                    </label>
                    <input
                      type="number"
                      min={-1}
                      value={plan.propertyHighlights.limit}
                      onChange={e =>
                        updateField(key, 'propertyHighlights', {
                          limit: Number(e.target.value),
                        })
                      }
                      className="border-input bg-background text-foreground w-full rounded-lg border px-2 py-1.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="border-border space-y-2 border-t pt-3">
                <p className="text-foreground text-xs font-semibold">
                  Recursos Premium
                </p>
                {(
                  Object.keys(PREMIUM_FEATURE_LABELS) as Array<
                    keyof BusinessPlanDefinition['premiumFeatures']
                  >
                ).map(feat => (
                  <label
                    key={feat}
                    className="text-muted-foreground flex items-center gap-2 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={plan.premiumFeatures[feat]}
                      onChange={e =>
                        updatePremiumFeature(key, feat, e.target.checked)
                      }
                    />
                    {PREMIUM_FEATURE_LABELS[feat]}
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
