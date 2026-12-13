import { redirect } from 'next/navigation'

interface PageProps {
  params: Promise<{ slug: string }>
}

export default async function PropertyBeaconPage({ params }: PageProps) {
  const { slug } = await params
  redirect(`/imoveis/${slug}#mapa-imovel`)
}
