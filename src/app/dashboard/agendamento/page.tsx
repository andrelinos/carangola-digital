import { CalendarClock, Store } from 'lucide-react'
import Link from 'next/link'
import {
  getOwnerSchedulingDashboardData,
  getUserSchedulableProfiles,
} from '@/actions/scheduling/get-scheduling-data'
import { Button } from '@/components/ui/button'
import { SchedulingDashboardClient } from './_components/scheduling-dashboard-client'

interface SchedulingPageProps {
  searchParams: Promise<{ profileId?: string; checkout?: string }>
}

export default async function DashboardSchedulingPage({
  searchParams,
}: SchedulingPageProps) {
  const params = await searchParams
  const profiles = await getUserSchedulableProfiles()

  if (profiles.length === 0) {
    return (
      <div className="border-border bg-card mx-auto max-w-2xl rounded-2xl border p-8 text-center">
        <div className="bg-primary/10 text-primary mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl">
          <CalendarClock className="size-7" />
        </div>
        <h1 className="text-foreground text-2xl font-bold">
          Sistema de Agendamento
        </h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Para ativar sua agenda online, primeiro cadastre o perfil da sua
          empresa no Carangola Digital.
        </p>
        <Button asChild className="mt-6">
          <Link href="/dashboard/business">
            <Store className="mr-2 size-4" />
            Ir para Meus Negócios
          </Link>
        </Button>
      </div>
    )
  }

  const selectedProfile =
    profiles.find(p => p.id === params.profileId) ?? profiles[0]

  const result = await getOwnerSchedulingDashboardData(selectedProfile.id)

  if (!result.success) {
    return (
      <div className="border-border bg-card rounded-2xl border p-6 text-center">
        <p className="text-destructive text-sm font-medium">{result.error}</p>
      </div>
    )
  }

  return (
    <SchedulingDashboardClient
      profiles={profiles}
      initialData={result.data}
      checkoutStatus={params.checkout}
    />
  )
}
