'use client'

import { LoaderCircleIcon } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'

interface ButtonProviderProps {
  title: string
  provider: string
}

function resolveCallbackUrl(rawCallbackUrl: string | null): string {
  if (!rawCallbackUrl) return '/dashboard'

  try {
    const parsed = rawCallbackUrl.startsWith('/')
      ? new URL(rawCallbackUrl, 'http://localhost')
      : new URL(rawCallbackUrl)
    const path = `${parsed.pathname}${parsed.search}`

    if (parsed.pathname === '/acesso' || parsed.pathname === '/auth/signin') {
      return '/dashboard'
    }

    return path || '/dashboard'
  } catch {
    return '/dashboard'
  }
}

export function ButtonProvider({
  provider,
  title,
  ...rest
}: ButtonProviderProps) {
  const searchParams = useSearchParams()
  const [isLoading, setIsLoading] = useState(false)

  async function handleSignin() {
    try {
      setIsLoading(true)
      const callbackUrl = resolveCallbackUrl(searchParams.get('callbackUrl'))
      await signIn(provider, { callbackUrl })
    } catch {
      setIsLoading(false)
    }
  }

  return (
    <Button
      className="w-full max-w-xs"
      onClick={handleSignin}
      disabled={isLoading}
      {...rest}
    >
      {isLoading ? (
        <LoaderCircleIcon className="size-6 animate-spin" />
      ) : (
        `Entrar com ${title}`
      )}
    </Button>
  )
}
