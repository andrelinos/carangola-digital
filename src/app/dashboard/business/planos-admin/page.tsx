import { redirect } from 'next/navigation'
import { verifyAdmin } from '@/app/server/verify-admin.server'
import { getBusinessPlansConfig } from '@/lib/business/plans-store'
import { AdminBusinessPlansEditor } from './_components/admin-business-plans-editor'

export default async function AdminBusinessPlansPage() {
  const isAdmin = await verifyAdmin()
  if (!isAdmin) {
    redirect('/dashboard')
  }

  const plans = await getBusinessPlansConfig()

  return <AdminBusinessPlansEditor initialPlans={plans} />
}
