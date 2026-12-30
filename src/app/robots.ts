import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/private/',
          '/admin/',
          '/api/',
          '/dashboard',
          '/acesso',
          '/auth/',
          '/criar',
          '/compra',
          '/copy',
          '/recursos/',
          '/reivindicar-empresa',
          '/404',
          '/achados-e-perdidos',
          '/agendar/*/gerenciar/',
        ],
      },
    ],
    sitemap: 'https://carangoladigital.com.br/sitemap.xml',
  }
}
