import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Achados e Perdidos',
  robots: { index: false, follow: false },
}

export default function LostAndFoundPage() {
  return (
    <div className="flex size-full flex-col items-center justify-center pt-[25vh]">
      <h1 className="font-bold">Achados e perdidos</h1>
      <p className="nt-4 text-gray-400">Estamos trabalhando nisto</p>
    </div>
  )
}
