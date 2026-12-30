import { ArrowRight, Check, Store } from 'lucide-react'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  type PlanTypeProps,
  plansBusinessConfig,
} from '@/configs/plans-business'
import { formatCentsBRL } from '@/configs/plans-scheduling'

const BUSINESS_PLAN_ORDER: readonly PlanTypeProps[] = [
  'free',
  'basic',
  'pro',
  'master',
] as const

function formatQuantity(value: number, singular: string, plural: string): string {
  if (value === -1) return `${plural} ilimitados`
  return `${value} ${value === 1 ? singular : plural}`
}

export function BusinessPlansSpotlight() {
  return (
    <section
      id="planos-empresas"
      className="border-border/60 bg-background border-t py-16 md:py-20"
    >
      <div className="container mx-auto max-w-6xl px-4">
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <div className="bg-primary/10 text-primary mb-3 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold">
            <Store className="size-3.5" />
            Planos para Empresas e Anunciantes
          </div>
          <h2 className="text-foreground text-3xl font-bold tracking-tight md:text-4xl">
            Destaque seu negócio no guia comercial de Carangola
          </h2>
          <p className="text-muted-foreground mt-3 text-base leading-relaxed">
            Escolha o plano ideal para ampliar sua visibilidade nas buscas,
            exibir galeria de fotos, anunciar serviços e destacar seus imóveis e
            endereços no mapa.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {BUSINESS_PLAN_ORDER.map(key => {
            const plan = plansBusinessConfig[key]
            const tag = 'tag' in plan ? plan.tag : undefined
            const isHighlighted = plan.popular || key === 'pro'

            return (
              <article
                key={key}
                className={`border-border bg-card flex flex-col justify-between rounded-2xl border p-6 shadow-xs transition-all hover:shadow-md ${
                  isHighlighted ? 'border-primary ring-primary/15 ring-2' : ''
                }`}
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="text-card-foreground text-lg font-bold">
                      {plan.title}
                    </h3>
                    {tag ? (
                      <Badge variant="default">{tag}</Badge>
                    ) : plan.popular ? (
                      <Badge variant="secondary">POPULAR</Badge>
                    ) : null}
                  </div>

                  <p className="text-muted-foreground text-sm">
                    {plan.description}
                  </p>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="text-foreground text-3xl font-extrabold tracking-tight">
                      {plan.price === 0 ? 'Grátis' : formatCentsBRL(plan.price)}
                    </span>
                    {plan.price > 0 && (
                      <span className="text-muted-foreground text-sm">
                        {plan.frequency}
                      </span>
                    )}
                  </div>

                  <ul className="text-muted-foreground mt-6 space-y-2.5 text-sm">
                    <li className="flex items-start gap-2">
                      <Check className="text-primary mt-0.5 size-4 shrink-0" />
                      <span>
                        {formatQuantity(
                          plan.businessPhones.quantity,
                          'telefone de contato',
                          'telefones de contato'
                        )}
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="text-primary mt-0.5 size-4 shrink-0" />
                      <span>
                        {formatQuantity(
                          plan.addresses.quantity,
                          'endereço cadastrado',
                          'endereços cadastrados'
                        )}
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="text-primary mt-0.5 size-4 shrink-0" />
                      <span>
                        {formatQuantity(
                          plan.serviceListings.quantity,
                          'serviço anunciado',
                          'serviços anunciados'
                        )}
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="text-primary mt-0.5 size-4 shrink-0" />
                      <span>
                        {plan.imageGallery.enabled
                          ? `Galeria com até ${plan.imageGallery.limit} fotos`
                          : 'Perfil com logo e capa'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="text-primary mt-0.5 size-4 shrink-0" />
                      <span>
                        {formatQuantity(
                          plan.propertyHighlights.limit,
                          'imóvel em destaque',
                          'imóveis em destaque'
                        )}
                      </span>
                    </li>
                    {plan.premiumFeatures.prioritySearch && (
                      <li className="flex items-start gap-2">
                        <Check className="text-primary mt-0.5 size-4 shrink-0" />
                        <span>Topo das buscas + Selo verificado</span>
                      </li>
                    )}
                    {plan.premiumFeatures.hideCompetitors && (
                      <li className="flex items-start gap-2">
                        <Check className="text-primary mt-0.5 size-4 shrink-0" />
                        <span>Sem sugestões de concorrentes</span>
                      </li>
                    )}
                    {plan.premiumFeatures.analytics && (
                      <li className="flex items-start gap-2">
                        <Check className="text-primary mt-0.5 size-4 shrink-0" />
                        <span>Botão WhatsApp fixo + métricas</span>
                      </li>
                    )}
                  </ul>
                </div>

                <div className="mt-7">
                  <Button
                    asChild
                    variant={isHighlighted ? 'default' : 'outline'}
                    className="w-full"
                  >
                    <Link
                      href={
                        key === 'free'
                          ? '/dashboard/business?action=anunciar'
                          : '/dashboard/assinatura'
                      }
                    >
                      {key === 'free'
                        ? 'Cadastrar grátis'
                        : `Escolher ${plan.title}`}
                      <ArrowRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
