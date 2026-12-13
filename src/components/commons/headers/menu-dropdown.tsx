'use client'

import { ChevronDown } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import type { Session } from 'next-auth'
import { useState } from 'react'
import { getInitialsFullNameAvatar } from '@/utils/get-initials-full-names'

interface DropdownMenuProps {
  LogOut: () => void
  userInfo?: Session['user']
}

export function DropdownMenu({ LogOut, userInfo }: DropdownMenuProps) {
  const [menuIsOpen, setMenuIsOpen] = useState(false)

  function handleOpenMenu() {
    setMenuIsOpen(!menuIsOpen)
  }

  function handleLogOut() {
    LogOut()
  }

  return (
    <div className="md:relative" onMouseLeave={handleOpenMenu}>
      <button
        type="button"
        className="group bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground w-fit rounded-lg px-2 py-1 hover:cursor-pointer"
        onClick={handleOpenMenu}
        onMouseEnter={handleOpenMenu}
      >
        <div className="flex w-full items-center justify-start gap-1">
          <div className="bg-card text-card-foreground flex size-8 min-w-8 items-center justify-center overflow-hidden rounded-full text-sm font-medium">
            {userInfo?.image ? (
              <Image
                src={userInfo?.image}
                alt={userInfo?.name || ''}
                width={32}
                height={32}
                className="size-full object-cover"
              />
            ) : (
              getInitialsFullNameAvatar(userInfo?.name)
            )}
          </div>
          <div className="hidden items-center gap-1 md:flex">
            <span className="w-40 text-left font-medium text-nowrap group-hover:text-white">
              {userInfo?.name}
            </span>
            <ChevronDown className="text-muted-foreground group-hover:text-primary-foreground size-6 stroke-1" />
          </div>
        </div>
      </button>
      {menuIsOpen && (
        <div className="absolute right-6 w-[240px] bg-transparent py-1 font-medium transition-all duration-300 ease-in-out md:top-10 md:right-0 md:w-full">
          <div className="border-border bg-popover text-popover-foreground w-full rounded-lg border py-2 font-medium shadow-md">
            <div className="flex flex-col gap-2 py-4">
              <Link
                href={`/${userInfo?.myProfileLink}`}
                className="px-4 text-left transition-all duration-300 ease-in-out hover:cursor-pointer hover:pl-5.5"
              >
                Meu perfil
              </Link>
              <button
                type="button"
                onClick={handleLogOut}
                className="px-4 text-left transition-all duration-300 ease-in-out hover:cursor-pointer hover:pl-5.5"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
