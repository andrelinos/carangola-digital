'use client'

import { ChatBubbleQuestion, Menu } from 'iconoir-react'
import {
  Home,
  LayoutPanelLeft,
  PhoneCall,
  Search,
  Store,
  X,
} from 'lucide-react'
import type { Session } from 'next-auth'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { manageAuth } from '@/actions/manage-auth'

import { ManageAuthButton } from '@/components/commons/manage-auth-button'
import { Link } from '@/components/ui/link'

interface MenusProps {
  hasProfileLink: boolean
  session: Session | null
  isOwner?: boolean
  isUserAuth?: boolean
}

export function Menus({
  hasProfileLink,
  session,
  isOwner,
  isUserAuth,
}: MenusProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  function handleOpen() {
    setIsOpen(!isOpen)
  }

  const getProfileLink = () => {
    if (!session) return null
    if (!hasProfileLink) return '/criar'
    if (isOwner) return null
    if (isUserAuth) return null

    return `/${session.user.myProfileLink}`
  }

  const _profileLink = getProfileLink()

  return (
    <>
      <button type="button" className="p-0" onClick={handleOpen}>
        <Menu className="text-foreground flex size-8" />
      </button>
      {mounted &&
        isOpen &&
        createPortal(
          <div className="bg-background text-foreground fixed inset-0 z-[100] flex min-h-dvh w-full flex-col items-center gap-4 overflow-y-auto">
            <div className="flex w-full items-center justify-end p-6">
              <button
                type="button"
                className="p-0"
                onClick={handleOpen}
                aria-label="Fechar menu"
              >
                <X className="size-8" />
              </button>
            </div>
            <div className="flex w-full flex-1 flex-col items-center justify-center pb-10">
              <ul className="flex w-full max-w-[380px] flex-col items-center gap-1 p-2">
                <Link
                  href="/"
                  title="Página inicial"
                  variant="primary"
                  onClick={handleOpen}
                  className="flex text-xl"
                >
                  <Home size={24} className="text-blue-400" />
                  Página inicial
                </Link>

                <Link
                  href="/business"
                  title="Estabelecimentos comerciais"
                  variant="primary"
                  onClick={handleOpen}
                  className="flex text-xl"
                >
                  <Store size={24} className="text-blue-500" />
                  Estabelecimentos comerciais
                </Link>

                <Link
                  variant="primary"
                  href="/achados-e-perdidos"
                  title="Achados e Perdidos"
                  onClick={handleOpen}
                  className="flex text-xl"
                >
                  <Search size={24} className="text-green-500" />
                  Achados e Perdidos
                </Link>

                <Link
                  variant="primary"
                  href="/como-funciona"
                  title="Como funciona"
                  onClick={handleOpen}
                  className="flex text-xl"
                >
                  <ChatBubbleQuestion className="text-purple-500" />
                  Como funciona
                </Link>
                <Link
                  variant="primary"
                  href="/como-funciona"
                  title="Telefones úteis"
                  onClick={handleOpen}
                  className="flex text-xl"
                >
                  <PhoneCall className="text-blue-600" />
                  Telefones úteis
                </Link>
              </ul>

              {session && hasProfileLink && (
                <Link
                  variant="primary"
                  href={`/${session?.user?.myProfileLink}/dashboard`}
                  title="Painel de controle"
                  onClick={handleOpen}
                  className="flex text-xl"
                >
                  <LayoutPanelLeft className="text-orange-500" />
                  Painel de controle
                </Link>
              )}
              {session && !hasProfileLink && (
                <Link
                  variant="primary"
                  href="/criar"
                  onClick={handleOpen}
                  className="text-xl md:text-base"
                >
                  Criar perfil
                </Link>
              )}
              <form
                action={manageAuth}
                className="flex w-full justify-center py-8"
              >
                <ManageAuthButton session={session} />
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
