import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  MapPin,
  MessageCircle,
  QrCode,
  Search,
  ShieldCheck,
  Store,
  TrendingUp,
} from 'lucide-react'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const PLATFORM_BENEFITS = [
  {
    icon: Search,
    title: 'Busca Local Inteligente',
    description:
      'Encontre comércios, serviços e imóveis filtrando por categoria, bairro e distância no mapa.',
  },
  {
    icon: CalendarClock,
    title: 'Agendamento Online 24h',
    description:
      'Clientes escolhem serviço, profissional e horário disponível direto no site, sem filas nem ligações.',
  },
  {
    icon: MessageCircle,
    title: 'Contato Direto no WhatsApp',
    description:
      'Negocie e tire dúvidas diretamente com empresas, prestadores e proprietários, sem intermediários.',
  },
  {
    icon: MapPin,
    title: 'Mapa Interativo e Rotas',
    description:
      'Localize estabelecimentos e imóveis em Carangola/MG com abertura direta de rotas no Google Maps.',
  },
  {
    icon: QrCode,
    title: 'Materiais Prontos para o Balcão',
    description:
      'Gere QR Code, display de mesa e adesivo no painel para levar clientes físicos ao seu perfil e agenda.',
  },
  {
    icon: TrendingUp,
    title: 'Presença Otimizada no Google',
    description:
      'Páginas rápidas com SEO estruturado para sua empresa, serviço ou imóvel aparecer nas buscas locais.',
  },
] as const

const AUDIENCE_COLUMNS = [
  {
    badge: 'Para quem mora ou visita Carangola',
    title: 'Resolva o seu dia com agilidade',
    icon: ShieldCheck,
    items: [
      'Consulte horários de funcionamento, telefones e avaliações reais',
      'Agende serviços online sem precisar criar conta',
      'Compare casas, apartamentos e lotes para venda ou aluguel',
      'Acesse telefones úteis de emergência, saúde e órgãos públicos',
    ],
    ctaLabel: 'Explorar o guia',
    ctaHref: '/business',
  },
  {
    badge: 'Para empresas, profissionais e corretores',
    title: 'Mais clientes sem pagar comissão',
    icon: Store,
    items: [
      'Página profissional completa com fotos, redes sociais e mapa',
      'Agenda online com controle de profissionais, serviços e horários',
      'Anúncio de serviços avulsos e imóveis em um único painel',
      'Gestão simples pelo celular com estatísticas de acesso',
    ],
    ctaLabel: 'Cadastrar meu negócio grátis',
    ctaHref: '/dashboard/business?action=anunciar',
  },
] as const

export function PlatformBenefits() {
  return (
    <section
      id="beneficios"
      className="border-border/60 bg-background border-b py-16 md:py-20"
    >
      <div className="container mx-auto max-w-6xl px-4">
        {/* Section Heading */}
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <Badge variant="secondary" className="mb-3 px-3 py-1">
            Por que usar o Carangola Digital
          </Badge>
          <h2 className="text-foreground text-3xl font-bold tracking-tight md:text-4xl">
            Benefícios pensados para conectar toda a cidade
          </h2>
          <p className="text-muted-foreground mt-3 text-base leading-relaxed">
            Uma plataforma completa que reúne descoberta local, agendamento
            online, marketplace de serviços e imóveis com visual limpo e foco em
            resultado.
          </p>
        </div>

        {/* 6 Core Benefit Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_BENEFITS.map(benefit => {
            const Icon = benefit.icon
            return (
              <article
                key={benefit.title}
                className="border-border bg-card hover:border-primary/40 rounded-2xl border p-6 shadow-xs transition-all hover:shadow-md"
              >
                <div className="bg-primary/10 text-primary mb-4 flex size-11 items-center justify-center rounded-xl">
                  <Icon className="size-5" />
                </div>
                <h3 className="text-card-foreground text-lg font-bold">
                  {benefit.title}
                </h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  {benefit.description}
                </p>
              </article>
            )
          })}
        </div>

        {/* Two-Column Audience Value Proposition */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {AUDIENCE_COLUMNS.map(column => {
            const Icon = column.icon
            return (
              <div
                key={column.title}
                className="border-border bg-secondary/35 flex flex-col justify-between rounded-2xl border p-6 md:p-8"
              >
                <div>
                  <div className="mb-4 flex items-center gap-2.5">
                    <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                      <Icon className="size-5" />
                    </div>
                    <span className="text-primary text-xs font-semibold tracking-wide uppercase">
                      {column.badge}
                    </span>
                  </div>
                  <h3 className="text-foreground text-2xl font-bold tracking-tight">
                    {column.title}
                  </h3>
                  <ul className="mt-5 space-y-3">
                    {column.items.map(item => (
                      <li
                        key={item}
                        className="text-muted-foreground flex items-start gap-2.5 text-sm"
                      >
                        <CheckCircle2 className="text-primary mt-0.5 size-4 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 flex flex-wrap gap-3">
                  <Button asChild>
                    <Link href={column.ctaHref}>
                      {column.ctaLabel}
                      <ArrowRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                  {column.ctaHref === '/business' && (
                    <Button asChild variant="outline">
                      <Link href="/imoveis">
                        <Building2 className="mr-2 size-4" />
                        Ver imóveis
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
