'use client'

import { motion } from 'framer-motion'
import { ArrowRight, HelpCircle, PackageSearch, PhoneCall } from 'lucide-react'
import Link from 'next/link'

const communityFeatures = [
  {
    title: 'Telefones Úteis',
    description:
      'Acesse rapidamente telefones de emergência, saúde e serviços públicos essenciais.',
    href: '/telefones-uteis',
    icon: PhoneCall,
    color: 'text-blue-500 bg-blue-500/10',
  },
  {
    title: 'Achados e Perdidos',
    description:
      'Perdeu ou encontrou algo em Carangola? Ajude a nossa comunidade local.',
    href: '/achados-e-perdidos',
    icon: PackageSearch,
    color: 'text-emerald-500 bg-emerald-500/10',
  },
  {
    title: 'Como Funciona',
    description:
      'Veja como é fácil encontrar o que precisa ou anunciar sua empresa e imóveis.',
    href: '/como-funciona',
    icon: HelpCircle,
    color: 'text-amber-500 bg-amber-500/10',
  },
]

export function CommunityFeatures() {
  return (
    <section className="bg-background py-14 md:py-16">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="mb-12 text-center">
          <h2 className="text-foreground text-3xl font-bold tracking-tight lg:text-4xl">
            Sua Central de Utilidade
          </h2>
          <p className="text-muted-foreground mx-auto mt-4 max-w-2xl">
            Serviços e informações úteis para facilitar o dia a dia de quem vive
            em Carangola.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {communityFeatures.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Link
                href={feature.href}
                className="group border-border/80 bg-card hover:border-primary/40 flex h-full flex-col items-center rounded-2xl border p-6 text-center transition-all hover:shadow-xl"
              >
                <div
                  className={`mb-5 flex size-16 items-center justify-center rounded-2xl transition-transform group-hover:scale-110 group-hover:-rotate-3 ${feature.color}`}
                >
                  <feature.icon className="size-8" />
                </div>
                <h3 className="text-card-foreground mb-2 text-xl font-bold">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground mb-8 text-sm leading-relaxed">
                  {feature.description}
                </p>
                <div className="text-primary mt-auto flex items-center gap-2 text-sm font-semibold">
                  Acessar agora <ArrowRight className="size-4" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
