import styles from './problem-section.module.css'
import { Card, Container, Section, SectionHeading } from '@/components/landing/ui'

function BusyReceptionVisual() {
  return (
    <div className={styles.receptionInterface} role="img" aria-label="Recepción del consultorio: atención a pacientes, gestión de citas, tareas administrativas y una llamada sin atender">
      <div className={styles.receptionHeading}>
        <span className={styles.receptionDot} aria-hidden="true" />
        <span>Recepción del consultorio</span>
      </div>

      <div className={styles.responsibilityRows} aria-hidden="true">
        <div className={styles.responsibilityRow}>
          <svg viewBox="0 0 24 24" className={styles.activityIcon} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>
          <span>Atención a pacientes</span>
          <svg viewBox="0 0 24 24" className={styles.clockIcon} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
        </div>
        <div className={styles.responsibilityRow}>
          <svg viewBox="0 0 24 24" className={styles.activityIcon} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" /></svg>
          <span>Gestión de citas</span>
          <svg viewBox="0 0 24 24" className={styles.clockIcon} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
        </div>
        <div className={styles.responsibilityRow}>
          <svg viewBox="0 0 24 24" className={styles.activityIcon} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4.5V3h6v1.5M9 11h6M9 15h6" /><path d="M7.5 11h.01M7.5 15h.01" /></svg>
          <span>Tareas administrativas</span>
          <svg viewBox="0 0 24 24" className={styles.clockIcon} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
        </div>
      </div>

      <div className={styles.missedCallRow}>
        <span className={styles.missedCallIcon} aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7.1 3.8h2.4l1.2 4.1-1.8 1.7a15 15 0 0 0 5.5 5.5l1.7-1.8 4.1 1.2v2.4a2 2 0 0 1-2.2 2A15.7 15.7 0 0 1 5.1 6 2 2 0 0 1 7.1 3.8Z" /><path d="m15.5 4.5 5 5m0-5-5 5" /></svg>
        </span>
        <span className={styles.missedCallCopy}>
          <span className={styles.missedCallTitle}>Llamada sin atender</span>
          <span className={styles.missedCallDetail}>Paciente nuevo</span>
        </span>
      </div>
    </div>
  )
}

function ClosedOfficeVisual() {
  return (
    <svg className={`${styles.visualSvg} ${styles.closedOfficeSvg}`} viewBox="0 0 320 250" aria-hidden="true" focusable="false" fontFamily="inherit">
      <rect x="0.5" y="0.5" width="319" height="249" rx="12" fill="#FFFFFF" stroke="#E3E7EB" />
      <circle cx="34" cy="34" r="9" fill="none" stroke="#258DB0" strokeWidth="1.7" />
      <path d="M34 29v5l3.5 2" fill="none" stroke="#258DB0" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <text x="51" y="38" fontSize="12" fill="#64748B">Fuera de horario</text>
      <text x="160" y="112" fontSize="43" fontWeight="500" textAnchor="middle" fill="#303039" letterSpacing="-1.8">21:37</text>
      <text x="160" y="133" fontSize="12" textAnchor="middle" fill="var(--hp-color-subtle)">Consultorio cerrado</text>
      <rect x="13" y="170" width="294" height="44" rx="8" fill="#FFF5F5" stroke="#F1DCDC" />
      <circle cx="37" cy="192" r="15" fill="#FCEBEC" />
      <path d="M7.1 3.8h2.4l1.2 4.1-1.8 1.7a15 15 0 0 0 5.5 5.5l1.7-1.8 4.1 1.2v2.4a2 2 0 0 1-2.2 2A15.7 15.7 0 0 1 5.1 6 2 2 0 0 1 7.1 3.8Z" transform="translate(28.4 183.4) scale(.72)" fill="none" stroke="#D76C6C" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m40.5 185 5 5m0-5-5 5" stroke="#D76C6C" strokeWidth="1.3" strokeLinecap="round" />
      <text x="60" y="196" fontSize="12" fontWeight="500" fill="#414148">1 llamada perdida</text>
    </svg>
  )
}

export default function ProblemSection() {
  return (
    <Section spacing="none" className={styles.problemSection} aria-labelledby="problem-heading">
      <Container className={styles.inner}>
        <header className={styles.header}>
          <SectionHeading
            eyebrow="LA REALIDAD DE TU CONSULTORIO"
            title="Los pacientes no siempre vuelven a llamar."
            titleClassName={styles.heading}
            titleId="problem-heading"
            description="Incluso con un excelente equipo, hay momentos en los que atender todas las llamadas resulta difícil."
            descriptionClassName={styles.intro}
          />
        </header>

        <div className={styles.cards} data-reveal-stagger>
          <Card as="article" className={styles.card} data-reveal-item>
            <div className={styles.visual}><BusyReceptionVisual /></div>
            <h3 className={styles.cardTitle}>Tú o tu equipo están ocupados.</h3>
            <p className={styles.cardDescription}>Atendiendo pacientes, gestionando citas o realizando tareas administrativas. No siempre es posible contestar cada llamada.</p>
          </Card>
          <Card as="article" className={styles.card} data-reveal-item>
            <div className={styles.visual}><ClosedOfficeVisual /></div>
            <h3 className={styles.cardTitle}>Cuando no están.</h3>
            <p className={styles.cardDescription}>Por las noches, los fines de semana o durante las vacaciones, tus pacientes siguen necesitando atención.</p>
          </Card>
        </div>

        <p className={styles.closing} data-reveal data-reveal-delay="160">
          <span>Una llamada sin atender.</span>
          <span className={styles.closingAccent}>Una posible cita perdida.</span>
        </p>
      </Container>
    </Section>
  )
}
