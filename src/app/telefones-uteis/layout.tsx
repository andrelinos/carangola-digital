import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Telefones Úteis em Carangola/MG',
  description:
    'Lista atualizada de telefones úteis, emergências, saúde, segurança, serviços públicos e órgãos municipais de Carangola/MG.',
  alternates: {
    canonical: '/telefones-uteis',
  },
}

export default function TelefonesUteisLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return children
}
