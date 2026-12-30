import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { Suspense } from 'react'

import { Loading } from '@/components/commons/loading'
import { authOptions } from '@/lib/auth'

import { ButtonProvider } from './components/button-provider'

export const metadata: Metadata = {
  title: 'Entrar',
  robots: { index: false, follow: false },
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked:
    'Este e-mail já está associado a outra forma de acesso. Tente novamente com Google.',
  OAuthSignin:
    'Não foi possível iniciar o login com o Google. Tente novamente.',
  OAuthCallback: 'Erro ao validar o retorno do Google. Tente novamente.',
  AccessDenied: 'Acesso negado. Verifique sua conta e tente novamente.',
  Default: 'Não foi possível concluir o acesso. Tente novamente.',
}

interface SignInPageProps {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function SignIn({ searchParams }: SignInPageProps) {
  const session = await getServerSession(authOptions)

  if (session) {
    redirect('/dashboard')
  }

  const resolvedParams = searchParams ? await searchParams : {}
  const errorKey =
    typeof resolvedParams.error === 'string' ? resolvedParams.error : null
  const errorMessage = errorKey
    ? (AUTH_ERROR_MESSAGES[errorKey] ?? AUTH_ERROR_MESSAGES.Default)
    : null

  return (
    <Suspense fallback={<Loading />}>
      <div className="container mx-auto flex min-h-[calc(100vh-240px)] w-full flex-col items-center justify-center px-4 py-10">
        <h2 className="text-foreground text-center text-3xl font-semibold">
          Olá, seja muito bem vindo!
        </h2>
        <div className="flex w-full flex-col items-center gap-6">
          <span className="text-muted-foreground pt-2 text-center">
            Para continuar, você precisa acessar sua conta
          </span>

          {errorMessage && (
            <div
              role="alert"
              className="border-destructive/30 bg-destructive/10 text-destructive w-full max-w-md rounded-xl border px-4 py-3 text-center text-sm font-medium"
            >
              {errorMessage}
            </div>
          )}

          <h2 className="text-muted-foreground text-2xl font-medium">
            Acesse sua conta
          </h2>
          <div className="border-border bg-card flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border p-6 shadow-xs">
            <h2 className="text-card-foreground font-medium">
              Acesso via rede social
            </h2>

            <ButtonProvider title="Google" provider="google" />
          </div>
        </div>
      </div>
    </Suspense>
  )
}
