'use client'

import clsx from 'clsx'
import { CardShield, ChatBubbleQuestion, Menu } from 'iconoir-react'
import {
  BuildingIcon,
  Home,
  LayoutPanelLeft,
  Moon,
  PhoneCall,
  Search,
  Store,
  Sun,
  X,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { Session } from 'next-auth'
import { signOut } from 'next-auth/react'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { Button } from '@/components/ui/button'
import { Link } from '@/components/ui/link'

interface Props {
  hasProfileLink: boolean
  session: Session | null
}

export function Menus({ session }: Props) {
  const router = useRouter()

  const [isOpen, setIsOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const { resolvedTheme, setTheme } = useTheme()

  useEffect(() => {
    setMounted(true)
  }, [])

  const isDarkMode = mounted && resolvedTheme === 'dark'

  const toggleTheme = () => {
    setTheme(isDarkMode ? 'light' : 'dark')
  }

  const hasProfileLink = session?.user?.hasProfileLink

  function handleOpen() {
    setIsOpen(!isOpen)
  }

  async function handleLogOut() {
    await signOut()

    router.replace('/')
  }

  return (
    <div className="flex w-fit items-center gap-2">
      {session ? (
        <Button
          variant="ghost"
          onClick={handleLogOut}
          className="hover:cursor-pointer hover:text-rose-400"
        >
          Sair
        </Button>
      ) : (
        <Link variant="ghost" href="/acesso">
          Entrar
        </Link>
      )}
      <div className="">
        {/* O botão "Hambúrguer" para abrir o menu mobile */}
        <button type="button" className="p-0" onClick={handleOpen}>
          <Menu className="text-muted-foreground flex size-8" />
        </button>

        {/* O menu modal em tela cheia */}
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
                <ul className="flex w-full max-w-[380px] flex-col items-center gap-4 p-2">
                  <Link
                    href="/"
                    title="Página inicial"
                    variant="scale"
                    onClick={handleOpen}
                    className="group text-foreground hover:text-primary flex text-xl font-medium"
                  >
                    <Home className="text-muted-foreground group-hover:text-primary size-5" />
                    Página inicial
                  </Link>
                  {session && (
                    <Link
                      variant="scale"
                      href="/dashboard"
                      title="Painel de controle"
                      onClick={handleOpen}
                      className="group text-foreground hover:text-primary flex text-xl font-medium"
                    >
                      <LayoutPanelLeft className="text-muted-foreground group-hover:text-primary" />
                      Painel de controle
                    </Link>
                  )}

                  <Link
                    href="/business"
                    title="Estabelecimentos comerciais"
                    variant="scale"
                    onClick={handleOpen}
                    className="group text-foreground hover:text-primary flex text-xl font-medium"
                  >
                    <Store className="text-muted-foreground group-hover:text-primary size-5" />
                    Comércios e Serviços
                  </Link>

                  <Link
                    href="/imoveis"
                    title="Imóveis comerciais e residenciais"
                    variant="scale"
                    onClick={handleOpen}
                    className="group text-foreground hover:text-primary flex text-xl font-medium"
                  >
                    <BuildingIcon className="text-muted-foreground group-hover:text-primary size-5" />
                    Imóveis e Relacionados
                  </Link>

                  <Link
                    variant="scale"
                    href="/achados-e-perdidos"
                    title="Achados e Perdidos"
                    onClick={handleOpen}
                    className="group text-foreground hover:text-primary flex text-xl font-medium"
                  >
                    <Search className="text-muted-foreground group-hover:text-primary size-5" />
                    Achados e Perdidos
                  </Link>

                  <Link
                    variant="scale"
                    href="/como-funciona"
                    title="Como funciona"
                    onClick={handleOpen}
                    className="group text-foreground hover:text-primary flex text-xl font-medium"
                  >
                    <ChatBubbleQuestion className="text-muted-foreground group-hover:text-primary" />
                    Como funciona
                  </Link>
                  <Link
                    variant="scale"
                    href="/telefones-uteis"
                    title="Telefones úteis"
                    onClick={handleOpen}
                    className="group text-foreground hover:text-primary flex text-xl font-medium"
                  >
                    <PhoneCall className="text-muted-foreground group-hover:text-primary" />
                    Telefones úteis
                  </Link>
                </ul>

                {/* Links/Ações de Autenticação Mobile */}
                {session && !hasProfileLink && (
                  <Link
                    variant="scale"
                    href="/criar"
                    title="Criar perfil"
                    onClick={handleOpen}
                    className="group text-foreground hover:text-primary flex text-xl font-medium"
                  >
                    <CardShield className="text-muted-foreground group-hover:text-primary" />
                    Criar perfil
                  </Link>
                )}
                <div className="border-border mx-auto mt-8 flex w-full max-w-xs flex-col items-center justify-center gap-4 border-t py-8">
                  {session ? (
                    <Button
                      onClick={handleLogOut}
                      variant="outline"
                      className={clsx(
                        'w-full px-4 transition-colors duration-300 ease-in-out hover:cursor-pointer',
                        {
                          'hover:border-rose-400 hover:bg-rose-400 hover:text-white':
                            session,
                        }
                      )}
                    >
                      Sair
                    </Button>
                  ) : (
                    <Link
                      variant="outline"
                      href="/acesso"
                      onClick={handleOpen}
                      className="w-full"
                    >
                      Entrar
                    </Link>
                  )}
                  <div>
                    <Button
                      variant="ghost"
                      onClick={toggleTheme}
                      className="text-foreground hover:bg-accent hover:ring-border transition-colors hover:cursor-pointer hover:ring-1"
                      aria-label="Alternar tema"
                    >
                      {isDarkMode ? (
                        <Sun className="h-5 w-5" />
                      ) : (
                        <Moon className="h-5 w-5" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>
    </div>
  )
}
