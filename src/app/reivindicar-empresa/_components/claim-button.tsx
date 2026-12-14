'use client'

import { Check, Copy, ExternalLink, Loader2, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { createClaimRequest } from '@/actions/business/create-claim-request'
import { Button } from '@/components/ui/button'

interface ClaimButtonProps {
  slug: string
  businessName: string
}

const INSTAGRAM_URL = 'https://ig.me/m/carangoladigital'

function buildClaimMessage(businessName: string, protocolCode: string): string {
  return `Olá! Gostaria de reivindicar a empresa "${businessName}" no Carangola Digital.\nProtocolo: ${protocolCode}`
}

export default function ClaimButton({ slug, businessName }: ClaimButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [protocolCode, setProtocolCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function copyMessage(code: string) {
    const message = buildClaimMessage(businessName, code)
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(message)
        setCopied(true)
        toast.success('Mensagem com protocolo copiada!')
        setTimeout(() => setCopied(false), 3000)
        return true
      }
    } catch {
      // Fallback handled by visible protocol box
    }
    return false
  }

  async function handleClaimClick() {
    if (isLoading) return
    setIsLoading(true)

    try {
      const result = await createClaimRequest(slug)

      if (!result.success || !result.protocolCode) {
        toast.error(result.error || 'Não foi possível gerar o protocolo.')
        return
      }

      setProtocolCode(result.protocolCode)
      await copyMessage(result.protocolCode)

      setTimeout(() => {
        window.open(INSTAGRAM_URL, '_blank', 'noopener,noreferrer')
      }, 1200)
    } catch {
      toast.error('Erro ao iniciar reivindicação. Tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }

  if (protocolCode) {
    return (
      <div className="border-primary/25 bg-primary/5 mt-6 space-y-3 rounded-xl border p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
              Protocolo gerado
            </p>
            <p className="text-primary font-mono text-lg font-black tracking-wider">
              {protocolCode}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copyMessage(protocolCode)}
            className="h-9 rounded-lg text-xs"
          >
            {copied ? (
              <>
                <Check className="mr-1.5 size-3.5 text-emerald-500" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="mr-1.5 size-3.5" />
                Copiar mensagem
              </>
            )}
          </Button>
        </div>

        <Button
          type="button"
          onClick={() =>
            window.open(INSTAGRAM_URL, '_blank', 'noopener,noreferrer')
          }
          className="bg-primary text-primary-foreground hover:bg-primary/90 h-10 w-full rounded-xl text-sm font-semibold"
        >
          <ExternalLink className="mr-2 size-4" />
          Abrir Instagram para enviar
        </Button>
      </div>
    )
  }

  return (
    <Button
      type="button"
      onClick={handleClaimClick}
      disabled={isLoading}
      className="bg-primary text-primary-foreground hover:bg-primary/90 mt-6 h-11 w-full rounded-xl font-bold shadow-sm transition"
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 size-4 animate-spin" />
          Gerando protocolo...
        </>
      ) : (
        <>
          <ShieldCheck className="mr-2 size-4" />
          Confirmar Reivindicação
        </>
      )}
    </Button>
  )
}
