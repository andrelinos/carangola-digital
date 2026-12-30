import '@/styles/globals.css'

import { GoogleAnalytics } from '@next/third-parties/google'
import type { Metadata } from 'next'
import { Quicksand } from 'next/font/google'
import { Toaster } from 'sonner'

import { CookieBanner } from '@/components/commons/cookie-banner'
import { Footer } from '@/components/commons/footer'
import { HeaderHome } from '@/components/commons/headers'
import { PageTransition, StairTransition } from '@/components/effects'
import { cn } from '@/lib/utils'
import { AuthProvider } from '@/providers/session-provider'
import { ThemeProvider } from '@/providers/theme-provider'
import { serverEnv } from '@/utils/env'

const quicksand = Quicksand({
  variable: '--font-quicksand',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  metadataBase: new URL('https://carangoladigital.com.br'),

  title: {
    default: 'Carangola Digital | Guia Comercial, Serviços e Imóveis',
    template: '%s | Carangola Digital',
  },
  description:
    'Encontre lojas, prestadores de serviços, imóveis para aluguel e venda em Carangola/MG. O Carangola Digital é o guia comercial completo da cidade.',
  keywords: [
    'Carangola',
    'Carangola MG',
    'Carangola Digital',
    'Guia Comercial',
    'Negócios Locais',
    'Imóveis',
    'Lojas',
    'Serviços',
    'Empresas',
    'Aluguel de Imóveis',
    'Venda de Imóveis',
    'Comércio Local',
    'Diretório de Empresas',
  ],

  openGraph: {
    title: 'Carangola Digital | Guia Comercial, Serviços e Imóveis',
    description: 'Encontre lojas, serviços e imóveis em Carangola/MG.',
    url: 'https://carangoladigital.com.br',
    siteName: 'Carangola Digital',
    images: [
      {
        url: '/images/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Carangola Digital - Guia Comercial, Serviços e Imóveis em Carangola/MG',
      },
    ],
    locale: 'pt_BR',
    type: 'website',
  },

  twitter: {
    card: 'summary_large_image',
    title: 'Carangola Digital | Guia Comercial, Serviços e Imóveis',
    description: 'Encontre lojas, serviços e imóveis em Carangola/MG.',
    images: ['/images/og-image.png'],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body
        className={cn(
          'bg-background text-foreground antialiased',
          quicksand.className
        )}
      >
        <GoogleAnalytics gaId={serverEnv.ANALYTICS_GOOGLE_ID} />
        <AuthProvider>
          <ThemeProvider>
            <StairTransition />
            <PageTransition>
              <HeaderHome />
              {children}
              <CookieBanner />
            </PageTransition>
            <Toaster richColors position="top-right" />
            <Footer />
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
