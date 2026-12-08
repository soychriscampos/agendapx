import { redirectAuthenticatedUser } from '@/lib/auth'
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
    </div>
  )
}
