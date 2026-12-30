import { ArrowLeft, ShieldCheck, Store, UserCheck } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'

import { getProfileData } from '@/app/server/get-profile-data'
import { authOptions } from '@/lib/auth'
import ClaimButton from './_components/claim-button'

export const metadata: Metadata = {
  title: 'Reivindicar Empresa',
  robots: { index: false, follow: false },
}

interface PageSearchParams {
  slug?: string
}

interface ReivindicarEmpresaPageProps {
  searchParams: Promise<PageSearchParams>
}

export default async function ReivindicarEmpresaPage({
  searchParams,
}: ReivindicarEmpresaPageProps) {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    redirect('/acesso')
  }

  const { slug } = await searchParams
  const normalizedSlug = typeof slug === 'string' ? slug.trim() : ''
  const profile = normalizedSlug
    ? await getProfileData(normalizedSlug, session.user.id)
    : null

  if (!profile) {
    return (
      <div className="bg-background flex min-h-[70vh] items-center justify-center p-4">
        <div className="border-border bg-card w-full max-w-md rounded-2xl border p-8 text-center shadow-sm">
          <div className="bg-secondary text-muted-foreground mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl">
            <Store className="size-7" />
          </div>
          <h1 className="text-card-foreground text-xl font-bold">
            Empresa não encontrada
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Não foi possível localizar o perfil solicitado para reivindicação.
          </p>
          <Link
            href="/business"
            className="bg-primary text-primary-foreground hover:bg-primary/90 mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition"
          >
            <ArrowLeft className="size-4" />
            Voltar para Empresas
          </Link>
        </div>
      </div>
    )
  }

  if (profile.userId === session.user.id) {
    return (
      <div className="bg-background flex min-h-[70vh] items-center justify-center p-4">
        <div className="border-border bg-card w-full max-w-md rounded-2xl border p-8 text-center shadow-sm">
          <div className="bg-primary/15 text-primary mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl">
            <UserCheck className="size-7" />
          </div>
          <h1 className="text-card-foreground text-xl font-bold">
            Este perfil já é seu
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Você já é o proprietário de <strong>{profile.name}</strong> e pode
            editá-lo diretamente.
          </p>
          <Link
            href={`/business/${profile.slug}`}
            className="bg-primary text-primary-foreground hover:bg-primary/90 mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition"
          >
            <ArrowLeft className="size-4" />
            Ir para o perfil
          </Link>
        </div>
      </div>
    )
  }

  if (profile.hasOwner) {
    return (
      <div className="bg-background flex min-h-[70vh] items-center justify-center p-4">
        <div className="border-border bg-card w-full max-w-md rounded-2xl border p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="size-7" />
          </div>
          <h1 className="text-card-foreground text-xl font-bold">
            Empresa já verificada
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            <strong>{profile.name}</strong> já possui um proprietário cadastrado
            na plataforma.
          </p>
          <Link
            href={`/business/${profile.slug}`}
            className="bg-primary text-primary-foreground hover:bg-primary/90 mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition"
          >
            <ArrowLeft className="size-4" />
            Voltar ao perfil
          </Link>
        </div>
      </div>
    )
  }

  const primaryCategory =
    Array.isArray(profile.categories) && profile.categories.length > 0
      ? profile.categories[0]
      : profile.category
  const neighborhood = profile.businessAddresses?.[0]?.neighborhood

  return (
    <div className="bg-background flex min-h-[75vh] items-center justify-center px-4 py-10">
      <div className="border-border bg-card w-full max-w-lg rounded-2xl border p-6 shadow-sm sm:p-8">
        <Link
          href={`/business/${profile.slug}`}
          className="text-muted-foreground hover:text-foreground mb-5 inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          Voltar ao perfil
        </Link>

        <div className="mb-6 flex flex-col items-center text-center">
          <div className="bg-primary/15 text-primary mb-3 flex size-12 items-center justify-center rounded-2xl">
            <ShieldCheck className="size-6" />
          </div>
          <h1 className="text-card-foreground text-2xl font-bold tracking-tight">
            Reivindicar esta Empresa
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm">
            Gere um código de protocolo seguro para comprovar a titularidade do
            estabelecimento.
          </p>
        </div>

        <div className="space-y-3">
          <div className="border-border/70 bg-secondary/40 flex items-start gap-3 rounded-xl border p-4">
            <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-xl">
              <Store className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                Estabelecimento
              </p>
              <p className="text-card-foreground truncate text-base font-bold">
                {profile.name}
              </p>
              {(primaryCategory || neighborhood) && (
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {[primaryCategory, neighborhood].filter(Boolean).join(' • ')}
                </p>
              )}
            </div>
          </div>

          <div className="border-border/70 bg-secondary/40 flex items-start gap-3 rounded-xl border p-4">
            <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-xl">
              <UserCheck className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                Conta solicitante
              </p>
              <p className="text-card-foreground truncate text-sm font-semibold">
                {session.user.name || 'Usuário autenticado'}
              </p>
              {session.user.email && (
                <p className="text-muted-foreground truncate text-xs">
                  {session.user.email}
                </p>
              )}
            </div>
          </div>
        </div>

        <ClaimButton slug={profile.slug} businessName={profile.name} />

        <p className="text-muted-foreground mt-4 text-center text-xs leading-relaxed">
          <strong>Como funciona:</strong> ao clicar em{' '}
          <strong>Confirmar Reivindicação</strong>, geramos um código de
          protocolo exclusivo, copiamos a mensagem pronta e abrimos o Instagram
          para você colar e enviar.
        </p>
      </div>
    </div>
  )
}
