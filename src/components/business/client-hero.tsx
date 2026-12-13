'use client'

import { motion } from 'framer-motion'
import {
  HeartPulse,
  Rocket,
  ShoppingBag,
  Store,
  Utensils,
  Wrench,
} from 'lucide-react'
import SearchFormBusiness from '@/components/form-search'

const floatingIcons = [
  {
    icon: Utensils,
    color: 'text-orange-500',
    bg: 'bg-orange-500/10',
    delay: 0,
  },
  { icon: Store, color: 'text-blue-500', bg: 'bg-blue-500/10', delay: 0.2 },
  {
    icon: HeartPulse,
    color: 'text-emerald-500',
    bg: 'bg-emerald-500/10',
    delay: 0.4,
  },
  {
    icon: Wrench,
    color: 'text-purple-500',
    bg: 'bg-purple-500/10',
    delay: 0.1,
  },
  {
    icon: ShoppingBag,
    color: 'text-pink-500',
    bg: 'bg-pink-500/10',
    delay: 0.3,
  },
]

export function ClientHero() {
  return (
    <section className="bg-background relative overflow-hidden pt-20 pb-8 lg:pt-24 lg:pb-10">
      {/* Decorative Gradients */}
      <div className="bg-primary/20 absolute top-[-10%] left-[-10%] size-[420px] rounded-full opacity-50 blur-[120px]" />
      <div className="absolute top-[20%] right-[-5%] size-[340px] rounded-full bg-blue-500/20 opacity-50 blur-[100px]" />

      <div className="relative container mx-auto px-4">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          {/* Left Content */}
          <div className="flex flex-col items-start text-left">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="border-primary/20 bg-primary/5 text-primary mb-3 flex items-center rounded-full border px-3.5 py-1 text-xs font-semibold shadow-sm backdrop-blur-md"
            >
              <Rocket className="mr-1.5 size-3.5" />O Guia Mais Completo da
              Cidade
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
              className="text-foreground max-w-2xl text-3xl leading-[1.1] font-extrabold tracking-tighter md:text-4xl lg:text-5xl"
            >
              Conecte-se com o <br />
              <span className="from-primary bg-linear-to-r to-blue-600 bg-clip-text text-transparent">
                melhor de Carangola
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
              className="text-muted-foreground mt-3 max-w-xl text-sm leading-relaxed md:text-base"
            >
              Descubra lojas incríveis, serviços excepcionais e os melhores
              restaurantes locais. Encontre tudo que você precisa em uma
              experiência totalmente moderna.
            </motion.p>
          </div>

          {/* Right Floating Elements (Hidden on smaller screens to avoid clutter) */}
          <div className="relative hidden h-[230px] w-full lg:block">
            {/* Center Main Orb */}
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1, type: 'spring' }}
              className="from-primary/20 absolute inset-0 m-auto flex size-36 items-center justify-center rounded-full border border-white/20 bg-linear-to-br to-blue-500/20 shadow-xl backdrop-blur-3xl dark:border-white/5"
            >
              <div className="text-center">
                <span className="text-primary block text-2xl font-black">
                  +500
                </span>
                <span className="text-foreground/80 text-[11px] font-semibold tracking-wider uppercase">
                  Negócios Locais
                </span>
              </div>
            </motion.div>

            {/* Orbiting Icons */}
            {floatingIcons.map((item, i) => {
              const angle = (i * 360) / floatingIcons.length
              const radius = 105
              const x = Math.cos((angle * Math.PI) / 180) * radius
              const y = Math.sin((angle * Math.PI) / 180) * radius

              return (
                <motion.div
                  key={String(i)}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    x: [x, x + 10, x - 10, x],
                    y: [y, y - 10, y + 10, y],
                  }}
                  transition={{
                    opacity: { duration: 0.5, delay: 0.5 + item.delay },
                    scale: {
                      duration: 0.5,
                      delay: 0.5 + item.delay,
                      type: 'spring',
                    },
                    x: { duration: 6 + i, repeat: Infinity, ease: 'easeInOut' },
                    y: { duration: 5 + i, repeat: Infinity, ease: 'easeInOut' },
                  }}
                  className={`absolute inset-0 m-auto flex size-11 items-center justify-center rounded-xl border border-white/20 shadow-lg backdrop-blur-md dark:border-white/5 ${item.bg}`}
                >
                  <item.icon className={`size-5 ${item.color}`} />
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Full-width Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3, ease: 'easeOut' }}
          className="relative z-10 mt-6 w-full"
        >
          {/* Glassmorphic wrapper for the search */}
          <div className="from-primary/30 absolute -inset-1 rounded-2xl bg-linear-to-r to-blue-500/30 opacity-40 blur-xl transition duration-1000 hover:opacity-100 hover:duration-200"></div>
          <div className="relative rounded-2xl bg-white/80 p-1.5 shadow-xl ring-1 ring-slate-900/5 backdrop-blur-xl dark:bg-slate-900/80 dark:ring-white/10">
            <SearchFormBusiness />
          </div>
        </motion.div>
      </div>
    </section>
  )
}
