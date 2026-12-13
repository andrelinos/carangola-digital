'use client'

import { motion } from 'framer-motion'
import {
  ArrowRight,
  HeartPulse,
  Home,
  Key,
  ShoppingBag,
  Utensils,
  Wrench,
} from 'lucide-react'
import Link from 'next/link'

const popularCategories = [
  {
    name: 'Restaurantes',
    href: '/business?cat=Restaurantes#explorar',
    icon: Utensils,
    color: 'text-red-500 bg-red-500/10',
    description: 'Bares e lanchonetes',
  },
  {
    name: 'Saúde',
    href: '/business?cat=Saúde#explorar',
    icon: HeartPulse,
    color: 'text-emerald-500 bg-emerald-500/10',
    description: 'Clínicas e farmácias',
  },
  {
    name: 'Serviços',
    href: '/business?cat=Serviços#explorar',
    icon: Wrench,
    color: 'text-blue-500 bg-blue-500/10',
    description: 'Profissionais locais',
  },
  {
    name: 'Lojas',
    href: '/business?cat=Lojas#explorar',
    icon: ShoppingBag,
    color: 'text-orange-500 bg-orange-500/10',
    description: 'Comércio em geral',
  },
  {
    name: 'Alugar Imóvel',
    href: '/imoveis?listingType=Aluguel#explorar',
    icon: Key,
    color: 'text-purple-500 bg-purple-500/10',
    description: 'Casas e apartamentos',
  },
  {
    name: 'Comprar Imóvel',
    href: '/imoveis?listingType=Venda#explorar',
    icon: Home,
    color: 'text-indigo-500 bg-indigo-500/10',
    description: 'Invista no seu futuro',
  },
]

export function PopularCategories() {
  return (
    <section className="border-border/60 bg-secondary/40 border-b py-14 md:py-16">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="mb-10 flex flex-col items-center justify-between gap-4 md:flex-row md:items-end">
          <div className="text-center md:text-left">
            <h2 className="text-foreground text-3xl font-bold tracking-tight lg:text-4xl">
              O que você procura?
            </h2>
            <p className="text-muted-foreground mt-2">
              Explore as categorias mais acessadas em Carangola.
            </p>
          </div>
          <Link
            href="/business#explorar"
            className="text-primary flex items-center gap-2 text-sm font-semibold hover:underline"
          >
            Ver todas as categorias <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {popularCategories.map((category, index) => (
            <motion.div
              key={category.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="h-full"
            >
              <Link
                href={category.href}
                className="group border-border bg-card hover:border-primary/50 flex h-full flex-col items-center rounded-2xl border p-5 text-center shadow-sm transition-all hover:shadow-xl"
              >
                <div
                  className={`mb-4 flex size-14 shrink-0 items-center justify-center rounded-2xl transition-transform group-hover:scale-110 group-hover:rotate-3 ${category.color}`}
                >
                  <category.icon className="size-7" />
                </div>
                <div className="flex flex-1 flex-col justify-center">
                  <h3 className="text-card-foreground mb-1 line-clamp-2 leading-tight font-bold">
                    {category.name}
                  </h3>
                  <p className="text-muted-foreground hidden text-[10px] sm:line-clamp-2">
                    {category.description}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
