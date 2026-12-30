import { Rocket } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { trackServerEvent } from '@/lib/mixpanel'
import { CreateLinkForm } from './create-link-form'

export const metadata: Metadata = {
  title: 'Anunciar',
  description: 'Anuncie seu negócio no Carangola Digital',
  robots: { index: false, follow: false },
}

export default async function CreatePage() {
  trackServerEvent('create_page', {
    page: 'create',
  })

  const session = await getServerSession(authOptions)
  const user = session?.user

  if (!user) {
    redirect('/acesso')
  }

  return (
    <div>
      <div className="mx-auto flex h-screen max-w-xl flex-col items-center justify-center gap-4">
        <div className="flex items-center gap-4">
          <h1 className="font-bold text-4xl">Escolha seu link</h1>
          <Rocket className="size-10" />
        </div>
        <CreateLinkForm session={session} />
        <div>
          O criado, será o endereço de sua página de perfil no Carangola
          Digital. Ou seja, se você criar um link para o seu perfil, o link será
          algo como: https://carangoladigital.com.br/seu-nome.
        </div>
      </div>
    </div>
  )
}
