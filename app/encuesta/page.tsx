import type { Metadata } from 'next'
import { connection } from 'next/server'
import { SurveyFlow } from './survey-flow'

export const metadata: Metadata = {
  title: 'Encuesta para médicos | HelloPx',
  description: 'Cuéntanos cómo atiende tu consultorio las llamadas y solicitudes de cita.',
  alternates: { canonical: '/encuesta' },
  openGraph: {
    type: 'website',
    siteName: 'HelloPx',
    locale: 'es_MX',
    url: '/encuesta',
    title: 'Encuesta para médicos | HelloPx',
    description: 'Cuéntanos cómo atiende tu consultorio las llamadas y solicitudes de cita.',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'HelloPx, tu recepcionista virtual con IA y voz natural' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Encuesta para médicos | HelloPx',
    description: 'Cuéntanos cómo atiende tu consultorio las llamadas y solicitudes de cita.',
    images: [{ url: '/opengraph-image', alt: 'HelloPx, tu recepcionista virtual con IA y voz natural' }],
  },
  robots: { index: process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview', follow: process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview' },
}

export default async function SurveyPage() {
  await connection()
  return <SurveyFlow demoNumber="+15705198499" />
}
