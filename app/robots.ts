import type { MetadataRoute } from 'next'

const production = process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview'

export default function robots(): MetadataRoute.Robots {
  if (!production) return { rules: { userAgent: '*', disallow: '/' } }

  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/encuesta'],
      // /login intentionally remains crawlable so search engines can read its noindex directive.
      disallow: ['/api/', '/app/', '/master/', '/auth/', '/onboarding', '/confirmation/', '/deposit/'],
    },
    sitemap: 'https://hellopx.app/sitemap.xml',
  }
}
