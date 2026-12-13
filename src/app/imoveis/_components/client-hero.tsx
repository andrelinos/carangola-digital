'use client'

import { motion } from 'framer-motion'
import { Home } from 'lucide-react'
import SearchFormProperties from './form-search-properties'

export function ClientHero() {
  return (
    <section className="from-primary/5 via-background to-background relative overflow-hidden bg-linear-to-b pt-20 pb-8 lg:pt-24 lg:pb-10">
      {/* Decorative Circles */}
      <div className="bg-primary/5 absolute -top-24 -left-20 size-96 rounded-full opacity-60 blur-3xl" />
      <div className="bg-secondary/10 absolute top-1/4 -right-20 size-80 rounded-full opacity-40 blur-3xl" />

      <div className="relative container mx-auto px-4">
        <div className="flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-primary/10 text-primary mb-3 inline-flex items-center rounded-full px-3.5 py-1 text-xs font-medium"
          >
            <Home className="mr-1.5 size-3.5" />O melhor lugar para morar ou
            investir
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-foreground max-w-4xl text-3xl font-extrabold tracking-tight lg:text-5xl"
          >
            Encontre o imóvel ideal em{' '}
            <span className="text-primary">Carangola</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-muted-foreground mt-3 max-w-2xl text-sm md:text-base"
          >
            Explore nossa lista de casas, apartamentos e lotes disponíveis em
            Carangola e região para alugar ou vender.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-6 w-full"
          >
            <SearchFormProperties />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
