import { redirect } from 'next/navigation'
import { verifyAdmin } from '@/app/server/verify-admin.server'
import { getSchedulingPlansConfig } from '@/lib/scheduling/plans-store'
import { AdminPlansEditor } from './_components/admin-plans-editor'

export default async function AdminSchedulingPlansPage() {
  const isAdmin = await verifyAdmin()
  if (!isAdmin) {
    redirect('/dashboard')
  }

  const plans = await getSchedulingPlansConfig()

  return <AdminPlansEditor initialPlans={plans} />
}
