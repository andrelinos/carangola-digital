'use client'

import { motion } from 'framer-motion'
import { ArrowRight, MapPin, ShieldCheck, Star } from 'lucide-react'
import Link from 'next/link'
import type { ProfileDataProps } from '@/_types/profile-data'
import type { PublicProfileCardData } from '@/actions/business/get-latest-public-profiles'
import { Badge } from '@/components/ui/badge'
import { SafeImage } from '@/components/ui/safe-image'
import { cn } from '@/lib/utils'
import { getOperatingStatus } from '@/utils/get-status-from-day/get-operating-status'

interface BusinessCardProps {
  profile: PublicProfileCardData | ProfileDataProps
  className?: string
}

export function BusinessCard({ profile, className }: BusinessCardProps) {
  const status = getOperatingStatus({
    schedule: profile.openingHours as any,
    currentTime: new Date(),
    holidayExceptions: profile.holidayExceptions,
  })

  const neighborhood = profile.businessAddresses?.[0]?.neighborhood
  const logo =
    profile.logoImageUrl ||
    ('imagePath' in profile ? profile.imagePath : null) ||
    '/default-image.webp'

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'group bg-card hover:border-primary/50 relative flex h-full min-h-[290px] w-full flex-col overflow-hidden rounded-2xl border shadow-sm transition-all hover:shadow-xl',
        className
      )}
    >
      {/* Header with Background Pattern/Gradient */}
      <div className="from-primary/15 via-primary/5 to-secondary/15 relative h-20 w-full bg-linear-to-br">
        {/* Decorative elements container with overflow-hidden so they don't leak */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="bg-primary/20 absolute -top-4 -right-4 size-24 rounded-full blur-3xl" />
          <div className="bg-secondary/20 absolute -bottom-4 -left-4 size-24 rounded-full blur-3xl" />
          <div className="from-background/50 absolute bottom-0 left-0 h-1/2 w-full bg-linear-to-t to-transparent" />
        </div>

        {/* Premium Badge */}
        <div className="absolute top-2 right-2 z-20">
          {profile.isPremium && (
            <Badge
              variant="default"
              className="flex items-center gap-1 border border-amber-500/20 bg-amber-500/10 px-1.5 py-0.5 text-amber-600 shadow-sm backdrop-blur-md hover:bg-amber-500/20 dark:bg-amber-500/20 dark:text-amber-400"
            >
              <Star className="size-2.5 fill-amber-500 text-amber-500" />
              <span className="text-[10px] font-semibold tracking-wider uppercase">
                Premium
              </span>
            </Badge>
          )}
        </div>

        {/* Overlapping Logo Container */}
        <div className="absolute -bottom-10 left-1/2 z-10 -translate-x-1/2">
          <div className="border-background relative size-20 overflow-hidden rounded-xl border-4 bg-white shadow-md transition-transform duration-300 group-hover:-translate-y-1 group-hover:shadow-lg">
            <SafeImage
              src={logo}
              alt={profile.name}
              fill
              className="object-contain"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col items-center px-3.5 pt-12 pb-4 text-center">
        <h3 className="text-foreground group-hover:text-primary mb-1 flex items-center justify-center gap-1 text-base font-bold tracking-tight transition-colors">
          <span className="line-clamp-1">{profile.name}</span>
          {profile.isVerified && (
            <ShieldCheck className="size-4 shrink-0 text-blue-500" />
          )}
        </h3>

        <div className="mb-2 flex justify-center">
          <Badge
            variant="secondary"
            className="bg-secondary/50 text-secondary-foreground text-[10px] font-medium uppercase"
          >
            {profile.category || 'Serviços'}
          </Badge>
        </div>

        {/* Status indicator always visible */}
        <div className="mb-2.5 flex justify-center text-xs font-medium">
          {status}
        </div>

        {neighborhood && (
          <div className="text-muted-foreground mb-3 flex items-center justify-center gap-1 text-xs">
            <MapPin className="text-primary/50 size-3.5 shrink-0" />
            <span className="line-clamp-1">{neighborhood}</span>
          </div>
        )}

        <div className="mt-auto w-full">
          <Link
            href={`/business/${profile.slug}`}
            className="group/btn bg-primary/5 text-primary hover:bg-primary hover:text-primary-foreground flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all"
          >
            Ver perfil
            <ArrowRight className="size-3.5 transition-transform group-hover/btn:translate-x-1" />
          </Link>
        </div>
      </div>
    </motion.div>
  )
}
