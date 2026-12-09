import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  if (process.env.NODE_ENV !== 'production' || process.env.VERCEL_ENV === 'preview') return []

  return [
    { url: 'https://hellopx.app/', changeFrequency: 'monthly', priority: 1 },
    { url: 'https://hellopx.app/encuesta', changeFrequency: 'yearly', priority: 0.5 },
  ]
}
