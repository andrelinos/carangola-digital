'use client'

import { motion } from 'framer-motion'
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Map as LucideMap,
  Store,
} from 'lucide-react'
import Link from 'next/link'

const HERO_PILLARS = [
  {
    title: 'Guia Comercial',
    description: 'Lojas, restaurantes, clínicas e empresas com horários e mapa.',
    cta: 'Explorar empresas',
    href: '/business',
    icon: Store,
    iconAccent: 'text-blue-700',
  },
  {
    title: 'Serviços Locais',
    description: 'Profissionais autônomos e prestadores com contato direto.',
    cta: 'Ver serviços',
    href: '/servicos',
    icon: Briefcase,
    iconAccent: 'text-emerald-700',
  },
  {
    title: 'Mercado Imobiliário',
    description: 'Casas, apartamentos e lotes para alugar ou comprar.',
    cta: 'Ver imóveis',
    href: '/imoveis',
    icon: Building2,
    iconAccent: 'text-indigo-700',
  },
  {
    title: 'Agendamento Online',
    description: 'Agende horários 24h ou ative a agenda digital da sua empresa.',
    cta: 'Ativar agenda',
    href: '/dashboard/agendamento',
    icon: CalendarClock,
    iconAccent: 'text-sky-700',
  },
] as const

const TRUST_HIGHLIGHTS = [
  '100% focado em Carangola/MG',
  'Contato direto pelo WhatsApp',
  'Sem comissões sobre vendas',
  'Cadastro inicial gratuito',
] as const

export function HomeHero() {
  return (
    <section className="relative overflow-hidden bg-linear-to-br from-blue-700 via-blue-800 to-indigo-950 pt-24 pb-14 text-white lg:pt-28 lg:pb-18 dark:from-slate-900 dark:via-blue-950 dark:to-slate-900">
      <div className="absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-20 -left-20 size-96 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="absolute top-1/4 -right-20 size-80 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(#fff_1px,transparent_1px)] bg-size-[20px_20px] opacity-[0.03]" />
      </div>

      <div className="relative z-10 container mx-auto max-w-6xl px-4">
        <div className="flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 backdrop-blur-md"
          >
            <LucideMap className="size-3.5 text-blue-200" />
            <span className="text-xs font-semibold tracking-wide text-blue-50">
              Portal Oficial de Negócios, Serviços e Imóveis em Carangola/MG
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="mb-4 max-w-4xl text-3xl leading-tight font-extrabold tracking-tight text-white md:text-5xl lg:text-6xl"
          >
            Tudo o que movimenta{' '}
            <span className="text-blue-300">Carangola</span> em um só lugar
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16 }}
            className="mx-auto mb-8 max-w-2xl text-base text-blue-100/85 md:text-lg lg:leading-relaxed"
          >
            Encontre empresas, contrate profissionais locais, agende horários
            online e descubra imóveis disponíveis com rapidez, transparência e
            contato direto.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.24 }}
            className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {HERO_PILLARS.map(pillar => {
              const Icon = pillar.icon
              return (
                <Link
                  key={pillar.title}
                  href={pillar.href}
                  className="group relative flex flex-col items-start rounded-2xl border border-white/15 bg-white/8 p-5 text-left backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/12 hover:shadow-2xl"
                >
                  <div
                    className={`mb-4 flex size-12 items-center justify-center rounded-xl bg-white shadow-md transition-transform group-hover:scale-105 ${pillar.iconAccent}`}
                  >
                    <Icon className="size-6 stroke-[1.75]" />
                  </div>
                  <h2 className="mb-1.5 text-lg font-bold text-white">
                    {pillar.title}
                  </h2>
                  <p className="mb-4 flex-1 text-xs leading-relaxed text-blue-100/80">
                    {pillar.description}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-200 transition-all group-hover:gap-2.5 group-hover:text-white">
                    {pillar.cta}
                    <ArrowRight className="size-3.5" />
                  </div>
                </Link>
              )
            })}
          </motion.div>

          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs font-medium text-blue-100/80"
          >
            {TRUST_HIGHLIGHTS.map(item => (
              <li key={item} className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 shrink-0 text-blue-300" />
                <span>{item}</span>
              </li>
            ))}
          </motion.ul>
        </div>
      </div>
    </section>
  )
}
