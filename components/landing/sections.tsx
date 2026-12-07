import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Check } from 'lucide-react'
import type { CSSProperties } from 'react'

import AppointmentCalculator from '@/components/appointment-calculator'
import LandingEnhancements from '@/components/landing-v5/landing-enhancements'
import ModeSelector from '@/components/landing-v5/mode-selector'
import ProblemSection from '@/components/problem-section/problem-section'
import VoiceCallDemo from '@/components/voice-call-demo/voice-call-demo'
import { Button, Card, Container, Icon, Section, SectionHeading } from './ui'
import styles from './sections.module.css'

const faqs = [
  ['¿Puedo activar y desactivar HelloPx cuando quiera?', 'Sí. La idea es que entre en acción en el momento que lo necesites.'],
  ['¿Qué pasa si salgo a un congreso o de vacaciones?', 'Sólo basta con bloquear esos días y HelloPx no ofrecerá citas mientras no estés.'],
  ['¿Necesito cambiar el número de mi consultorio?', 'No. Tus pacientes siguen llamando al número de siempre. HelloPx recibe las llamadas mediante el desvío de tu línea, siempre que sea compatible.'],
  ['¿Y si mi línea no permite desvío de llamadas?', 'Revisamos contigo las alternativas disponibles para tu línea.'],
  ['¿Puede trabajar junto con mi recepcionista?', 'Por supuesto. Y de hecho puede ayudarle a recibir las llamadas mientras atiende a los px que están en tu consultorio, así no se descuida nada.'],
  ['Sólo estoy yo en mi consultorio, ¿HelloPx es para mí?', 'HelloPx puede encargarse de todo el trabajo de recepción de llamadas mientras tú te enfocas en la consulta. Así que la respuesta es sí.'],
  ['¿HelloPx cuenta con agenda?', 'Sí. Esta agenda permite al asistente consultar disponibilidad, agendar y ver a quiénes llamar para confirmar su cita. Pero también tanto el asistente como tú, o alguien de tu equipo, pueden agregar citas o cancelarlas de manera manual.'],
]

const heroBenefits = [
  'Tu mismo número',
  'Atención inmediata',
  'Disponibilidad 24/7',
  'Especialización en áreas de la salud',
]

function VoiceWave({ id, bars }: { id: string; bars: number }) {
  return (
    <span className="wave" id={id} aria-hidden="true">
      {Array.from({ length: bars }, (_, index) => {
        const height = 7 + Math.round(Math.abs(Math.sin(index * 0.81) * Math.cos(index * 0.16)) * 30)
        const style = { '--h': `${height}px`, '--dur': `${0.7 + (index % 6) * 0.13}s`, '--delay': `${-index * 0.08}s` } as CSSProperties
        return <i key={index} style={style} />
      })}
    </span>
  )
}

export function LandingHeader() {
  return (
    <Container as="header" className={styles.nav}>
      <Link href="/" className="brand"><Image src="/logo.png?v=2" alt="" width={28} height={28} />HelloPx</Link>
      <nav aria-label="Navegación principal">
        <a href="#como">Cómo funciona</a>
        <a href="#calculadora">Calculadora</a>
        <a href="#faq">FAQ</a>
        <Button data-demo type="button">Agenda tu demo</Button>
      </nav>
    </Container>
  )
}

export function HeroSection() {
  return (
    <section className={styles.hero}>
      <Container className="hero-content">
        <p className="hero-eyebrow">Diseñado para consultorios y clínicas.</p>
        <h1>Sin llamadas perdidas.<br /><span className="blue">Sin citas perdidas.</span></h1>
        <p className="lead">HelloPx es tu recepcionista virtual con IA y voz natural. Te agendará citas, llamará para confirmarlas y atendará las llamadas de tus pacientes al instante, incluso fuera de horario.</p>
        <div className="hero-actions">
          <Button data-demo type="button">Agenda tu demo <Icon icon={ArrowUpRight} size="small" /></Button>
        </div>
      </Container>
      <VoiceCallDemo />
      <div className={styles.benefits} role="region" aria-label="Beneficios de HelloPx">
        <div className={styles.benefitsTrack}>
          {Array.from({ length: 6 }, (_, groupIndex) => (
            <ul className={styles.benefitsGroup} key={groupIndex} aria-hidden={groupIndex > 0 ? true : undefined}>
              {heroBenefits.map((benefit) => <li key={benefit}><Icon icon={Check} size="standard" />{benefit}</li>)}
            </ul>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HowItWorksSection() {
  return (
    <Section className={`${styles.how} reveal`} id="como" data-reveal>
      <Container>
        <SectionHeading eyebrow="CÓMO FUNCIONA" title="Contesta el teléfono, atiende a tus px y agenda tus citas." titleClassName="how-title" />
        <div className={styles.steps}>
          <article className={styles.step}><p className={styles.stepLabel}>01 · CONECTA</p><h3>Tu mismo número.</h3><p>Hacemos el enlace con tu línea actual. Tus px marcan y reciben llamadas del número que ya conocen (plan celular o sígueme para fijos).</p></article>
          <article className={styles.step}><p className={styles.stepLabel}>02 · CONVERSA</p><h3>Voz humana y en español.</h3><p>HelloPx atiende como lo haría cualquier asistente siguiendo las reglas de tu consultorio, resolviendo dudas y contestando de inmediato.</p></article>
          <article className={styles.step}><p className={styles.stepLabel}>03 · CITAS</p><h3>Agenda y recordatorios.</h3><p>El asistente consulta disponibilidad y se pone de acuerdo con tu px para concretar una cita. También llamará para confirmarlas.</p></article>
        </div>
      </Container>
    </Section>
  )
}

export function StatementSection() {
  return <Section className={`${styles.statement} reveal`} data-reveal><Container><h2>Integra al <i>team</i> de tu consultorio o clínica a un asistente disponible <span>24/7</span>.</h2></Container></Section>
}

export function ModeAndRulesSection() {
  return (
    <Section className={`${styles.choice} reveal`} data-reveal>
      <Container className={styles.choiceGrid}>
        <div>
          <SectionHeading title={<>Tú decides cuándo entra en <span className="blue">acción.</span></>} />
          <ModeSelector />
          <p className="mode-end">Activa o desactiva cuando lo necesites. Así, si alguien llama para pedir información o intentar agendar, siempre será atendido.</p>
        </div>
        <Card as="aside" className={styles.rules}>
          <h3>Reglas de tu consultorio</h3>
          <ul><li><Icon icon={Check} size="small" />Horarios de atención</li><li><Icon icon={Check} size="small" />Tipos de cita</li><li><Icon icon={Check} size="small" />Preguntas que hace al paciente</li><li><Icon icon={Check} size="small" />Confirmaciones</li><li><Icon icon={Check} size="small" />Información que puede dar</li><li><Icon icon={Check} size="small" />Días bloqueados</li></ul>
        </Card>
      </Container>
    </Section>
  )
}

export function CalculatorSection() {
  return (
    <Section className={`${styles.calculator} reveal`} id="calculadora" data-reveal>
      <Container>
        <SectionHeading title={<>Cuánto vale <span className="blue">lo que hoy se pierde</span> por teléfono.</>} description="Cada llamada es un posible px, descubre cuánto te están costando esas oportunidades. Desliza según tus estimaciones:" descriptionClassName="calc-intro" />
        <AppointmentCalculator />
      </Container>
    </Section>
  )
}

export function AudioPreviewSection() {
  return (
    <Section className={`${styles.audio} reveal`} data-reveal>
      <Container className="audio-center">
        <SectionHeading eyebrow="ESCUCHA A HELLOPX EN ACCIÓN" title="Descubre cómo sería hablar con el asistente." tone="inverse" />
        <button type="button" className={styles.audioVisual} aria-label="Vista previa del reproductor; no hay audio cargado" disabled><VoiceWave id="audio-wave" bars={31} /></button>
        <p className={styles.audioDisclaimer}>Este audio representa una llamada con el asistente. Se utiliza la voz de HelloPx; el doctor y sus datos son ficticios para esta prueba.</p>
        <Button variant="light" data-demo type="button">Agenda tu demo <Icon icon={ArrowUpRight} size="small" /></Button>
      </Container>
    </Section>
  )
}

export function LimitsSection() {
  return (
    <Section className={`${styles.limits} reveal`} data-reveal>
      <Container className={styles.limitsContent}>
        <SectionHeading title={<>Lo que HelloPx <span className="blue">no hace.</span></>} />
        <p><strong>No da consejo médico. No diagnostica ni receta.</strong> Sólo gestiona citas e información administrativa autorizada.</p>
      </Container>
    </Section>
  )
}

export function FAQSection() {
  return (
    <Section className={`${styles.faq} reveal`} id="faq" data-reveal>
      <Container>
        <SectionHeading title="Preguntas frecuentes." />
        <div className={styles.faqList}>{faqs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
      </Container>
    </Section>
  )
}

export function FinalCTASection() {
  return (
    <Section className={`${styles.final} reveal`} data-reveal>
      <Container className={styles.finalContent}>
        <h2>Sé de los primeros en conocer HelloPx.</h2>
        <p>Estamos construyendo el futuro con nuestros primeros consultorios y una mejor forma de atender llamadas, gestionar citas y dar seguimiento a tus px.</p>
        <Button data-demo type="button">Agenda tu demo <Icon icon={ArrowUpRight} size="small" /></Button>
        <small>Sin compromiso de contratación.</small>
      </Container>
    </Section>
  )
}

export function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <Container>
        <div className={styles.footerGrid}>
          <div><Link href="/" className="brand"><Image src="/logo.png?v=2" alt="" width={28} height={28} />HelloPx</Link><p>Asistente de voz con IA para consultorios. Contesta cuando lo necesites para que nunca dejes de atender las llamadas, incluso fuera de horario.</p></div>
          <div><h3>PRODUCTO</h3><a href="#como">Cómo funciona</a><a href="#calculadora">Calculadora</a><a href="#faq">FAQ</a></div>
          <div><h3>LEGAL</h3><Link href="/terms">Términos</Link><Link href="/privacy">Privacidad</Link><Link href="/data-deletion">Eliminación de datos</Link></div>
        </div>
        <div className={styles.footerBottom}><span>© HelloPx · <a href="https://x.com/soychriscampos">Christian Campos</a> · <span>{new Date().getFullYear()}</span></span><span>Hecho con <span className={styles.heart}>♥</span> en México</span></div>
      </Container>
    </footer>
  )
}

export function LandingClientEnhancements() {
  return <LandingEnhancements />
}

export { ProblemSection }
