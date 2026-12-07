import { redirectAuthenticatedUser } from '@/lib/auth'
import styles from './landing.module.css'
import {
  AudioPreviewSection,
  CalculatorSection,
  FAQSection,
  FinalCTASection,
  HeroSection,
  HowItWorksSection,
  LandingClientEnhancements,
  LandingFooter,
  LandingHeader,
  LimitsSection,
  ModeAndRulesSection,
  ProblemSection,
  StatementSection,
} from '@/components/landing/sections'

export default async function Home() {
  await redirectAuthenticatedUser()

  return (
    <div className={`${styles.landing} flex min-h-screen flex-col bg-white text-zinc-900`}>
      <LandingHeader />
      <main id="hellopx-landing" className="flex-1">
        <HeroSection />
        <ProblemSection />
        <HowItWorksSection />
        <StatementSection />
        <ModeAndRulesSection />
        <CalculatorSection />
        <AudioPreviewSection />
        <LimitsSection />
        <FAQSection />
        <FinalCTASection />
      </main>
      <LandingFooter />
      <LandingClientEnhancements />
    </div>
  )
}
