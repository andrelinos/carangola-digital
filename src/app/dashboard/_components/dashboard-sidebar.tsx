'use client'

import {
  Briefcase,
  Building2,
  CalendarClock,
  CreditCard,
  Home,
  LayoutDashboard,
  PanelLeft,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  StoreIcon,
  UserCircle,
} from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'

import { Loading } from '@/components/commons/loading'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function DashboardSidebar({ isAdmin }: { isAdmin?: boolean }) {
  const pathname = usePathname()
  const router = useRouter()

  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isLoading, setIsLoading] = useState(false)

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen)
  }

  function goToPath(path: string) {
    if (pathname === path) return
    setIsLoading(true)
    router.push(path)
  }

  const baseClasses =
    'flex items-center gap-3 rounded-xl px-4 py-2.5 transition-all duration-200 w-full justify-start text-sm group'
  const activeClasses =
    'bg-primary/10 dark:bg-primary/20 text-primary font-semibold shadow-none hover:bg-primary/15 dark:hover:bg-primary/25'
  const inactiveClasses =
    'bg-transparent text-slate-600 dark:text-slate-400 font-medium hover:bg-slate-50 dark:hover:bg-slate-800/55 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'

  return (
    <>
      {isSidebarOpen && (
        // biome-ignore lint/a11y/useSemanticElements: Semântica é de overlay
        <div
          role="button"
          tabIndex={0}
          aria-label="Fechar menu lateral"
          className="fixed inset-x-0 top-[72px] bottom-0 z-20 bg-black/50 md:hidden"
          onClick={toggleSidebar}
          onKeyDown={e => {
            // Aciona a função se o usuário apertar "Enter" ou "Espaço"
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              toggleSidebar()
            }
          }}
        />
      )}

      {!isSidebarOpen && (
        <Button
          variant="outline"
          size="icon"
          onClick={toggleSidebar}
          className="dark:border-slate-850 fixed top-[84px] left-6 z-40 rounded-full border-slate-200 bg-white shadow-md md:hidden dark:bg-slate-900"
        >
          <PanelLeft className="size-5 opacity-70 dark:text-slate-300" />
        </Button>
      )}

      <aside
        className={cn(
          'fixed top-[72px] left-0 z-30 h-[calc(100vh-72px)] w-64 transform border-r border-slate-100 bg-white px-4 py-8 text-slate-900 transition-transform duration-500 ease-in-out dark:border-slate-800/60 dark:bg-slate-900 dark:text-slate-100',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
          'md:translate-x-0'
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo Area */}
          <div className="mb-10 flex items-center gap-3 px-2">
            <div className="bg-primary/10 dark:bg-primary/20 rounded-2xl p-2">
              <LayoutDashboard className="text-primary size-6" />
            </div>
            <div>
              <h2 className="leading-none font-black tracking-tighter text-slate-900 dark:text-slate-100">
                PAINEL
              </h2>
              <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase dark:text-slate-500">
                Controle Geral
              </p>
            </div>
          </div>

          <nav className="flex-1 space-y-6">
            {/* Grupo: Principal */}
            <div className="space-y-1">
              <span className="mb-2 block px-4 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Principal
              </span>
              <Button
                className={cn(
                  baseClasses,
                  pathname === '/dashboard' ? activeClasses : inactiveClasses
                )}
                onClick={() => goToPath('/dashboard')}
                variant="ghost"
              >
                <Home className="size-5" />
                <span>Visão Geral</span>
              </Button>

              <Button
                className={cn(
                  baseClasses,
                  pathname.startsWith('/dashboard/perfil')
                    ? activeClasses
                    : inactiveClasses
                )}
                onClick={() => goToPath('/dashboard/perfil')}
                variant="ghost"
              >
                <UserCircle className="size-5" />
                <span>Meu Perfil</span>
              </Button>

              <Button
                className={cn(
                  baseClasses,
                  pathname.startsWith('/dashboard/assinatura')
                    ? activeClasses
                    : inactiveClasses
                )}
                onClick={() => goToPath('/dashboard/assinatura')}
                variant="ghost"
              >
                <CreditCard className="size-5" />
                <span>Assinatura</span>
              </Button>
            </div>

            {/* Grupo: Anúncios */}
            <div className="space-y-1">
              <span className="mb-2 block px-4 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Meus Anúncios
              </span>
              <Button
                className={cn(
                  baseClasses,
                  pathname.startsWith('/dashboard/business')
                    ? activeClasses
                    : inactiveClasses
                )}
                onClick={() => goToPath('/dashboard/business')}
                variant="ghost"
              >
                <StoreIcon className="size-5" />
                <span>Meus Negócios</span>
              </Button>

              <Button
                className={cn(
                  baseClasses,
                  pathname.startsWith('/dashboard/imoveis')
                    ? activeClasses
                    : inactiveClasses
                )}
                onClick={() => goToPath('/dashboard/imoveis')}
                variant="ghost"
              >
                <Building2 className="size-5" />
                <span>Meus Imóveis</span>
              </Button>

              <Button
                className={cn(
                  baseClasses,
                  pathname.startsWith('/dashboard/servicos')
                    ? activeClasses
                    : inactiveClasses
                )}
                onClick={() => goToPath('/dashboard/servicos')}
                variant="ghost"
              >
                <Briefcase className="size-5" />
                <span>Meus Serviços</span>
              </Button>

              <Button
                className={cn(
                  baseClasses,
                  pathname === '/dashboard/agendamento'
                    ? activeClasses
                    : inactiveClasses
                )}
                onClick={() => goToPath('/dashboard/agendamento')}
                variant="ghost"
              >
                <CalendarClock className="size-5" />
                <span>Agendamento</span>
              </Button>
            </div>

            {/* Grupo: Admin */}
            {isAdmin && (
              <div className="space-y-1 border-t border-slate-100 pt-4">
                <span className="mb-2 block px-4 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Painel Admin
                </span>
                <Button
                  className={cn(
                    baseClasses,
                    pathname.startsWith('/dashboard/todos-negocios')
                      ? activeClasses
                      : inactiveClasses
                  )}
                  onClick={() => goToPath('/dashboard/todos-negocios')}
                  variant="ghost"
                >
                  <Shield className="size-5" />
                  <span>Todos os Negócios</span>
                </Button>
                <Button
                  className={cn(
                    baseClasses,
                    pathname.startsWith('/dashboard/todos-imoveis')
                      ? activeClasses
                      : inactiveClasses
                  )}
                  onClick={() => goToPath('/dashboard/todos-imoveis')}
                  variant="ghost"
                >
                  <Building2 className="size-5" />
                  <span>Todos os Imóveis</span>
                </Button>
                <Button
                  className={cn(
                    baseClasses,
                    pathname.startsWith('/dashboard/reivindicacoes')
                      ? activeClasses
                      : inactiveClasses
                  )}
                  onClick={() => goToPath('/dashboard/reivindicacoes')}
                  variant="ghost"
                >
                  <ShieldCheck className="size-5" />
                  <span>Reivindicações</span>
                </Button>
                <Button
                  className={cn(
                    baseClasses,
                    pathname.startsWith('/dashboard/business/planos-admin')
                      ? activeClasses
                      : inactiveClasses
                  )}
                  onClick={() => goToPath('/dashboard/business/planos-admin')}
                  variant="ghost"
                >
                  <SlidersHorizontal className="size-5" />
                  <span>Planos Empresas</span>
                </Button>
                <Button
                  className={cn(
                    baseClasses,
                    pathname.startsWith('/dashboard/agendamento/planos-admin')
                      ? activeClasses
                      : inactiveClasses
                  )}
                  onClick={() =>
                    goToPath('/dashboard/agendamento/planos-admin')
                  }
                  variant="ghost"
                >
                  <SlidersHorizontal className="size-5" />
                  <span>Planos Agendamento</span>
                </Button>
              </div>
            )}
          </nav>

          <footer className="mt-auto border-t border-slate-100 pt-6 dark:border-slate-800/60">
            <div className="rounded-2xl border border-slate-200/50 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <p className="mb-1 text-center text-xs font-black tracking-widest text-slate-400 uppercase dark:text-slate-500">
                Versão do Sistema
              </p>
              <p className="text-center text-sm font-bold text-slate-900 dark:text-slate-100">
                v1.26.2
              </p>
            </div>
          </footer>
        </div>
      </aside>

      {isLoading && <Loading />}
    </>
  )
}
