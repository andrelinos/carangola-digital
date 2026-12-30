import { ArrowLeft, CalendarClock } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPublicSchedulingDataBySlug } from '@/actions/scheduling/get-scheduling-data'
import { Button } from '@/components/ui/button'
import { BookingFlow } from './_components/booking-flow'

interface BookingPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({
  params,
}: BookingPageProps): Promise<Metadata> {
  const { slug } = await params
  const data = await getPublicSchedulingDataBySlug(slug)

  if (!data || !data.enabled) {
    return {
      title: 'Agendamento indisponível',
      robots: { index: false, follow: false },
    }
  }

  return {
    title: `Agendar em ${data.businessName}`,
    description: `Agende seu horário online em ${data.businessName} pelo Carangola Digital. Escolha o serviço, profissional, data e horário disponíveis.`,
    alternates: {
      canonical: `/agendar/${encodeURIComponent(slug)}`,
    },
    openGraph: {
      title: `Agendar em ${data.businessName} | Carangola Digital`,
      description: `Escolha serviço, profissional e horário disponível em ${data.businessName}.`,
      url: `/agendar/${encodeURIComponent(slug)}`,
      locale: 'pt_BR',
      type: 'website',
      images: [
        {
          url: data.coverImageUrl || data.logoImageUrl || '/images/og-image.png',
          width: 1200,
          height: 630,
          alt: data.businessName,
        },
      ],
    },
  }
}

export default async function PublicBookingPage({ params }: BookingPageProps) {
  const { slug } = await params
  const data = await getPublicSchedulingDataBySlug(slug)

  if (!data) {
    notFound()
  }

  const isReady =
    data.enabled && data.services.length > 0 && data.professionals.length > 0

  return (
    <main className="bg-background min-h-screen pt-24 pb-16">
      <div className="container mx-auto max-w-3xl px-4">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Button variant="ghost" size="sm" asChild className="-ml-2">
            <Link href={`/business/${data.slug}`}>
              <ArrowLeft className="mr-1.5 size-4" />
              Voltar para {data.businessName}
            </Link>
          </Button>
        </div>

        <header className="border-border bg-card mb-6 rounded-2xl border p-6 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="bg-primary/10 text-primary flex size-12 shrink-0 items-center justify-center rounded-xl">
              <CalendarClock className="size-6" />
            </div>
            <div>
              <h1 className="text-foreground text-2xl font-bold tracking-tight">
                Agendar em {data.businessName}
              </h1>
              <p className="text-muted-foreground mt-1 text-sm">
                Escolha o serviço, o profissional e o melhor horário disponível.
              </p>
            </div>
          </div>
        </header>

        {!isReady ? (
          <div className="border-border bg-card rounded-2xl border p-8 text-center">
            <CalendarClock className="text-muted-foreground mx-auto mb-3 size-10" />
            <h2 className="text-foreground text-lg font-semibold">
              Agendamento online indisponível no momento
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Este estabelecimento ainda não ativou horários para agendamento
              online.
            </p>
            <Button asChild className="mt-5">
              <Link href={`/business/${data.slug}`}>
                Ver contatos da empresa
              </Link>
            </Button>
          </div>
        ) : (
          <BookingFlow data={data} />
        )}
      </div>
    </main>
  )
}
