import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { getAppointmentByTokenAction } from '@/actions/scheduling/appointments'
import { Button } from '@/components/ui/button'
import { ManageAppointmentClient } from './_components/manage-appointment-client'

export const metadata: Metadata = {
  title: 'Gerenciar Agendamento',
  robots: { index: false, follow: false },
}

interface ManagePageProps {
  params: Promise<{ slug: string; token: string }>
}

export default async function ManageAppointmentPage({
  params,
}: ManagePageProps) {
  const { slug, token } = await params
  const res = await getAppointmentByTokenAction({ slug, token })

  return (
    <main className="bg-background min-h-screen pt-24 pb-16">
      <div className="container mx-auto max-w-2xl px-4">
        <Button variant="ghost" size="sm" asChild className="-ml-2 mb-6">
          <Link href={`/agendar/${slug}`}>
            <ArrowLeft className="mr-1.5 size-4" />
            Fazer novo agendamento
          </Link>
        </Button>

        {!res.success ? (
          <div className="border-border bg-card rounded-2xl border p-8 text-center">
            <h1 className="text-foreground text-lg font-semibold">
              {res.error}
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Verifique se o link foi copiado corretamente.
            </p>
          </div>
        ) : (
          <ManageAppointmentClient
            slug={slug}
            token={token}
            initialAppointment={res.appointment}
            businessName={res.businessName}
            businessPhone={res.businessPhone}
            cancellationPolicyHours={res.cancellationPolicyHours}
          />
        )}
      </div>
    </main>
  )
}
