import { notFound, redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { getProfileData } from '@/app/server/get-profile-data'
import { verifyAdmin } from '@/app/server/verify-admin.server'
import { authOptions } from '@/lib/auth'
import { StickerContent } from './_components/sticker-content'

interface PageProps {
  params: Promise<{ slug: string }>
}

export default async function StickerPage({ params }: PageProps) {
  const { slug } = await params
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    redirect('/acesso')
  }

  const profile = await getProfileData(slug, session.user.id)

  if (!profile) {
    notFound()
  }

  const isOwner = profile.userId === session.user.id
  const isProfileAdmin = Boolean(
    profile.admins?.some(admin => admin.userId === session.user.id)
  )
  const isSystemAdmin = await verifyAdmin()

  if (!isOwner && !isProfileAdmin && !isSystemAdmin) {
    redirect('/dashboard/business')
  }

  return (
    <StickerContent
      slug={slug}
      establishmentName={profile.name || 'Sem nome'}
      logoUrl={profile.logoImageUrl || null}
    />
  )
}
