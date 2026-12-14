import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'

import { getAllClaimRequests } from '@/actions/business/manage-claim-requests.action'
import { verifyAdmin } from '@/app/server/verify-admin.server'
import { authOptions } from '@/lib/auth'
import { ClaimRequestsAdminClient } from './_components/claim-requests-admin-client'

export default async function ReivindicacoesAdminPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect('/acesso')
  }

  const isAdmin = await verifyAdmin()
  if (!isAdmin) {
    redirect('/dashboard')
  }

  const claims = await getAllClaimRequests()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-foreground text-2xl font-bold tracking-tight">
          Reivindicações de Empresas
        </h1>
        <p className="text-muted-foreground text-sm">
          Valide protocolos enviados pelos solicitantes e transfira a
          titularidade com segurança.
        </p>
      </div>

      <ClaimRequestsAdminClient initialClaims={claims} />
    </div>
  )
}
