import { redirect } from 'next/navigation'

interface PageProps {
  params: Promise<{ slug: string }>
}

export default async function BeaconPage({ params }: PageProps) {
  const { slug } = await params
  redirect(`/business/${slug}#mapa-negocio`)
}
