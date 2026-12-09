import { redirectAuthenticatedUser } from '@/lib/auth'
import type { Metadata } from 'next'
import styles from './landing.module.css'
import {
  CalculatorSection,
  FAQSection,
  FeaturesSection,
  FinalCTASection,
  HeroSection,
  HowItWorksSection,
  LandingClientEnhancements,
  LandingFooter,
  LandingHeader,
  LimitsSection,
  ModeAndRulesSection,
  ProblemSection,
  SpecializationSection,
} from '@/components/landing/sections'

const indexable = process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview'

export const metadata: Metadata = {
  title: 'HelloPx | Tu recepcionista virtual con IA y voz natural',
  description: 'Tu recepcionista virtual para consultorios y clínicas. Atiende llamadas, gestiona citas y ofrece atención a tus pacientes las 24 horas, los 7 días de la semana.',
  alternates: { canonical: '/' },
  robots: { index: indexable, follow: indexable },
}

export default async function Home() {
  await redirectAuthenticatedUser()

  return (
    <div className={`${styles.landing} flex min-h-screen flex-col bg-white text-zinc-900`}>
      <LandingHeader />
      <main id="hellopx-landing" className="flex-1">
        <HeroSection />
        <ProblemSection />
        <FeaturesSection />
        <SpecializationSection />
        <ModeAndRulesSection />
        <CalculatorSection />
        <HowItWorksSection />
        <LimitsSection />
        <FAQSection />
        <FinalCTASection />
      </main>
      <LandingFooter />
      <LandingClientEnhancements />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            { '@context': 'https://schema.org', '@type': 'Organization', name: 'HelloPx', url: 'https://hellopx.app', logo: 'https://hellopx.app/logo.png' },
            { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'HelloPx', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', url: 'https://hellopx.app', description: 'Tu recepcionista virtual para consultorios y clínicas. Atiende llamadas, gestiona citas y ofrece atención a tus pacientes las 24 horas, los 7 días de la semana.' },
          ]).replace(/</g, '\\u003c'),
        }}
      />
    </div>
  )
}
