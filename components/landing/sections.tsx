import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, CalendarDays, Check, CheckCircle2, Clock3, Headset, LockKeyhole, MessageCircle, MinusCircle, Phone, Settings2, ShieldCheck, WalletCards } from 'lucide-react'
import type { CSSProperties } from 'react'

import ScrollReveal from '@/components/scroll-reveal'
import ProblemSection from '@/components/problem-section/problem-section'
import VoiceCallDemo from '@/components/voice-call-demo/voice-call-demo'
import { Button, Card, Container, Icon, Section, SectionHeading } from './ui'
import styles from './sections.module.css'
import LandingInteractions from './landing-interactions'
import CommercialDemoBooking from './commercial-demo-booking'
import CookieConsent from './cookie-consent'
import CookiePreferencesLink from './cookie-preferences-link'

const benefits = ['Tu mismo número', 'Atención inmediata', 'Disponibilidad 24/7', 'Especialización en áreas de la salud']

export function LandingHeader() {
  return <Container as="header" className={styles.nav}>
    <Link href="/" className={styles.brand}><Image src="/logo.png?v=2" alt="" width={28} height={28} />Hello<span>Px</span></Link>
    <nav aria-label="Navegación principal"><a href="#como">Cómo funciona</a><a href="#calculadora">Calculadora</a><a href="#faq">FAQ</a><Button data-demo type="button">Agenda tu demo</Button></nav>
  </Container>
}

export function HeroSection() {
  return <section className={styles.hero} id="inicio">
    <Container className={styles.heroContent}>
      <p className={styles.heroEyebrow}>Diseñado para consultorios y clínicas.</p>
      <h1>Sin llamadas perdidas.<br /><span>Sin citas perdidas.</span></h1>
      <p className={styles.heroLead}>HelloPx crea tu recepcionista virtual con IA y voz natural para tu consultorio o clínica. Agenda citas, llama para confirmarlas y atiende las llamadas de tus pacientes al instante, incluso fuera de horario.</p>
      <Button data-demo type="button">Agenda tu demo <Icon icon={ArrowUpRight} size="small" /></Button>
    </Container>
    <div className={styles.demo}><VoiceCallDemo /></div>
    <div className={styles.marquee} role="region" aria-label={benefits.join(' · ')}><div className={styles.marqueeTrack} aria-hidden="true">{Array.from({ length: 4 }, (_, i) => <span key={i}>{benefits.map((item) => <span key={item}>{item}<b>·</b></span>)}</span>)}</div></div>
  </section>
}

export { ProblemSection }

function FeatureVisual({ children, className = '' }: { children: React.ReactNode; className?: string }) { return <div className={`${styles.illustration} ${className}`}>{children}</div> }
function FeatureCard({ icon, title, description, children, className = '' }: { icon: typeof Phone; title: string; description: string; children: React.ReactNode; className?: string }) {
  return <Card as="article" className={`${styles.featureCard} ${className}`} data-reveal-item><Icon icon={icon} size="featured" className={styles.featureIcon} /><h3>{title}</h3><p>{description}</p>{children}</Card>
}

function CalendarIllustration() {
  return <FeatureVisual><strong>Agenda del consultorio</strong><div className={styles.weekGrid} aria-label="Ejemplo de agenda semanal, lunes a viernes, de 9 a 12"><span></span>{['Lun', 'Mar', 'Mié', 'Jue', 'Vie'].map((d) => <span key={d}>{d}</span>)}{['09:00', '10:00', '11:00', '12:00'].map((time, row) => <div className={styles.weekRow} key={time}><span>{time}</span>{Array.from({ length: 5 }, (_, col) => <i key={col} className={(row + col) % 3 !== 1 ? styles.booked : ''} />)}</div>)}</div></FeatureVisual>
}

export function FeaturesSection() {
  return <Section className={styles.features} id="funcionalidades"><Container>
    <SectionHeading eyebrow="MUCHO MÁS QUE CONTESTAR LLAMADAS" title="Una recepcionista que conoce tu consultorio." description="Desde la primera llamada hasta la confirmación de una cita, tu recepcionista virtual se encarga de la atención telefónica inmediata de tus pacientes." />
    <div className={styles.featureGrid} data-reveal-stagger>
      <FeatureCard icon={Phone} title="Atiende cada llamada." description="Con voz natural, en español y sin hacer esperar a tus pacientes.">
        <FeatureVisual><div className={styles.visualHeader}><span className={styles.miniIcon}><Phone size={18} /></span><div><strong>Llamada entrante</strong><small>Paciente nuevo</small></div><span className={styles.callState}>En conversación</span></div><div className={styles.waveform} aria-hidden="true">{[8,14,22,12,30,18,26,11,34,17,24,12,30,20,10,26,16,32,13,22,9,28].map((h, i) => <i key={i} style={{ '--wave-h': `${h}px` } as CSSProperties} />)}</div><span className={styles.callTime}>01:24</span></FeatureVisual>
      </FeatureCard>
      <FeatureCard icon={CalendarDays} title="Agenda citas." description="Consulta tu disponibilidad y concreta citas durante la misma llamada.">
        <FeatureVisual><strong>Horarios disponibles</strong><div className={styles.slots}>{['09:00', '10:30', '12:00', '15:00', '16:00', '17:30'].map((time) => <span key={time} className={time === '16:00' ? styles.selectedSlot : ''}>{time}</span>)}</div><span className={styles.confirmed}>✓ Cita agendada · 16:00 h</span></FeatureVisual>
      </FeatureCard>
      <FeatureCard icon={CalendarDays} title="Confirma tus citas." description="Llama a tus pacientes antes de su consulta para confirmar su asistencia, sin ocupar el tiempo de tu equipo." className={styles.confirmationCard}>
        <FeatureVisual className={styles.appointments}><strong>Próximas citas</strong>{[['María G.', '09:00 h', 'Confirmada'], ['Carlos L.', '10:30 h', 'Confirmada'], ['Ana M.', '12:00 h', 'Pendiente']].map(([name, time, state]) => <div className={styles.appointmentRow} key={name}><span>{name}<small>{time}</small></span><b className={state === 'Pendiente' ? styles.pending : ''}>{state}</b></div>)}</FeatureVisual>
      </FeatureCard>
      <FeatureCard icon={MessageCircle} title="Resuelve dudas." description="Proporciona información autorizada sobre tus servicios, horarios, ubicación y precios.">
        <FeatureVisual className={styles.dialogue}><p><small>Paciente</small>¿Cuál es el costo de la consulta?</p><p><small>Recepcionista virtual</small>La primera consulta tiene un costo de $1,000.</p></FeatureVisual>
      </FeatureCard>
      <FeatureCard icon={CalendarDays} title="Todo en una agenda." description="Tu equipo y tu recepcionista virtual trabajan sobre la misma agenda."><CalendarIllustration /></FeatureCard>
    </div>
    <p className={styles.claim} data-reveal>Tú atiendes a tus pacientes.<br /><span>Tu recepcionista virtual de HelloPx atiende el teléfono.</span></p>
  </Container></Section>
}

export function SpecializationSection() {
  const rows = [[CalendarDays, 'Tus tipos de consulta', 'Duración, precios y requisitos.'], [Clock3, 'Tus tiempos', 'Horarios, vacaciones y disponibilidad.'], [CheckCircle2, 'Tus protocolos', 'Preguntas e información autorizada.'], [WalletCards, 'Tus condiciones', 'P. ej. Requisitos de anticipo para agendar.']] as const
  return <Section className={styles.specialization}><Container className={styles.specializationGrid}>
    <div className={styles.specializationCopy}><SectionHeading eyebrow="DISEÑADO PARA LA ATENCIÓN MÉDICA" title={<>Cada consultorio es diferente.<br /><span className={styles.blue}>Su recepcionista también debería serlo.</span></>} description="HelloPx crea una recepcionista virtual que conoce tus servicios, horarios y forma de trabajar. Tú estableces las reglas, ella las sigue." />
      <div className={styles.ruleList} data-reveal data-reveal-delay="240">{rows.map(([IconComponent, title, text]) => <div className={styles.ruleRow} key={title}><span><Icon icon={IconComponent} /></span><div><strong>{title}</strong><p>{text}</p></div></div>)}</div>
    </div>
    <div className={styles.configuration} data-reveal data-reveal-delay="240"><div className={styles.configurationPanel}>
      <div className={styles.configTitle}><span><Settings2 size={20} /></span><div><strong>Mi consultorio</strong><small>Configuración de recepcionista</small></div></div>
      <hr /><strong>Tipos de consulta</strong>
      <div className={styles.consultType}><b>Primera consulta <span>$1,000</span></b><small>◷ 60 min</small></div><div className={styles.consultType}><b>Seguimiento <span>$800</span></b><small>◷ 30 min</small></div>
      <hr /><strong>Días de atención</strong><div className={styles.days}>{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, i) => <span className={i < 5 ? styles.dayActive : ''} key={`${day}-${i}`}>{day}</span>)}</div><p className={styles.hours}>◷ 09:00 — 17:00 h</p>
      <hr /><div className={styles.deposit}><span><b>Solicitar anticipo</b><small>$500 por primera consulta</small></span><i aria-hidden="true" /></div><hr /><strong>Preguntas al paciente</strong>
      {['Nombre completo', '¿Es tu primera consulta?', 'Motivo de la consulta'].map((item) => <p className={styles.configCheck} key={item}><Check size={16} />{item}</p>)}
      <p className={styles.configDone}>✓ Configurada para tu consultorio</p>
    </div></div>
  </Container></Section>
}

export function ModeAndRulesSection() { return <LandingInteractions /> }

export function CalculatorSection() { return <LandingInteractions calculatorOnly /> }

export function HowItWorksSection() {
  return <Section className={styles.how} id="como"><Container>
    <SectionHeading eyebrow="COMENZAR ES SENCILLO" title="Tu recepcionista virtual en tres pasos." description="Te acompañamos desde la configuración de tu recepcionista hasta su primera llamada." />
    <div className={styles.steps} data-reveal-stagger>
      <article data-reveal-item><div className={styles.stepVisual}><strong><Settings2 size={18} />Tu consultorio</strong>{['Tipos de consulta', 'Horarios de atención', 'Reglas del consultorio'].map((x) => <span key={x}><Check size={15} />{x}</span>)}</div><p className={styles.stepLabel}>01 — PERSONALIZAMOS</p><h3>Creamos tu recepcionista.</h3><p>Configuramos su voz, la información de tu consultorio y las reglas que deberá seguir al atender a tus pacientes.</p></article>
      <article data-reveal-item><div className={`${styles.stepVisual} ${styles.connectVisual}`}><span>Tu número</span><i className={styles.connectionLink} aria-hidden="true" /><b><Check size={15} />Conexión verificada</b><i className={styles.connectionLink} aria-hidden="true" /><span>Recepcionista virtual</span></div><p className={styles.stepLabel}>02 — CONECTAMOS</p><h3>Enlazamos tu número.</h3><p>Configuramos el desvío de llamadas de tu línea telefónica. Tus pacientes siguen utilizando el número que ya conocen.</p></article>
      <article data-reveal-item><div className={`${styles.stepVisual} ${styles.activateVisual}`}><Phone size={27} /><strong>Recepcionista virtual</strong><span>● Disponible</span></div><p className={styles.stepLabel}>03 — ACTIVAMOS</p><h3>Lista para contestar.</h3><p>Realizamos pruebas contigo y, cuando todo esté listo, tu recepcionista virtual comienza a atender las llamadas.</p></article>
    </div>
    <div className={styles.howNote} data-reveal><p><Headset size={20} />Te acompañamos durante todo el proceso.</p><small>La conexión está sujeta a la compatibilidad de tu línea telefónica.</small></div>
  </Container></Section>
}

export function LimitsSection() {
  const yes = ['Gestiona y confirma citas.', 'Proporciona información autorizada.', 'Recopila los datos necesarios para agendar.', 'Sigue las reglas de tu consultorio.']
  const no = ['No realiza diagnósticos.', 'No prescribe medicamentos.', 'No proporciona consejos médicos.', 'No sustituye la atención de un profesional de la salud.']
  return <Section className={styles.limits}><Container>
    <div className={styles.limitsHeading}><span className={styles.shield} data-reveal><ShieldCheck size={32} /></span><SectionHeading eyebrow="TECNOLOGÍA CON RESPONSABILIDAD" title="La atención médica es tuya. La atención telefónica, de HelloPx." description="Tu recepcionista virtual tiene un propósito claro: facilitar la atención administrativa de tus pacientes, respetando los límites de su función." tone="inverse" /></div>
    <div className={styles.limitsGrid} data-reveal-stagger>{[[yes, CheckCircle2, 'Lo que sí hace.'], [no, MinusCircle, 'Lo que no hace.']].map(([items, IconComponent, heading]) => <Card as="article" variant="dark" className={styles.limitCard} data-reveal-item key={heading as string}><h3><Icon icon={IconComponent as typeof CheckCircle2} />{heading as string}</h3><hr />{(items as string[]).map((item) => <p key={item}><Icon icon={IconComponent as typeof CheckCircle2} size="small" />{item}</p>)}</Card>)}</div>
    <div className={styles.privacy} data-reveal data-reveal-delay="160"><LockKeyhole size={25} /><div><h3>La privacidad también importa.</h3><p>Conoce cómo tratamos la información y el alcance de nuestros servicios.</p><div><Link href="/privacy">Aviso de privacidad ↗</Link><Link href="/terms">Términos del servicio ↗</Link></div></div></div>
  </Container></Section>
}

export function FAQSection() {
  const items = [
    ['¿Necesito cambiar el número de mi consultorio?', 'No. Tus pacientes pueden seguir llamando al número de siempre. Configuramos el desvío de llamadas, siempre que tu línea telefónica sea compatible.'],
    ['¿Puedo utilizar HelloPx si ya tengo recepcionista?', 'Por supuesto. Tu recepcionista virtual puede atender las llamadas que tu equipo no pueda contestar, mientras este continúa realizando sus actividades habituales.'],
    ['¿Y si no tengo recepcionista?', 'Tu recepcionista virtual puede encargarse de la atención telefónica mientras tú te concentras en atender a tus pacientes.'],
    ['¿Puedo seguir gestionando mis citas manualmente?', 'Sí. HelloPx cuenta con una agenda integrada en la que tú y tu equipo pueden consultar, agregar y cancelar citas, además de las que gestione tu recepcionista virtual.'],
    ['¿Qué pasa si salgo de vacaciones o asisto a un congreso?', 'Puedes bloquear los días en los que no tendrás disponibilidad. Tu recepcionista virtual seguirá las reglas de tu agenda y no ofrecerá citas en esos periodos.'],
    ['¿Puedo solicitar un anticipo para agendar una cita?', 'Sí. Tu recepcionista virtual puede informar al paciente sobre el anticipo requerido y seguir el proceso establecido por tu consultorio. Esto no implica un cobro automático.'],
    ['¿Mis pacientes sabrán que hablan con una recepcionista virtual?', 'HelloPx está diseñado para ofrecer una conversación natural y transparente. La recepcionista virtual puede identificarse como tal al atender las llamadas.'],
    ['¿Qué pasa si un paciente hace una pregunta médica?', 'Tu recepcionista virtual se limita a proporcionar información administrativa autorizada. No diagnostica, receta ni ofrece consejos médicos.'],
    ['¿Cómo puedo saber si HelloPx es adecuado para mi consultorio?', 'Agenda una demostración. Revisaremos contigo tu forma de trabajar, las necesidades de tu consultorio y la compatibilidad de tu línea telefónica.'],
  ] as const
  return <Section className={styles.faq} id="faq"><Container><div className={styles.faqHeading}><SectionHeading eyebrow="RESOLVEMOS TUS DUDAS" title="Preguntas frecuentes." description="Todo lo que necesitas saber antes de integrar una recepcionista virtual a tu consultorio." /></div><div className={styles.faqList} data-reveal-stagger>{items.map(([q, a]) => <details name="hellopx-faq" data-reveal-item key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></Container></Section>
}

export function FinalCTASection() {
  return <Section className={styles.final}><Container className={styles.finalContent} data-reveal-stagger>
    <div className={styles.orb} aria-hidden="true" data-reveal-item><Image src="/logo.png?v=2" alt="" width={40} height={40} /></div>
    <p className={styles.finalEyebrow} data-reveal-item>ESTAMOS CONSTRUYENDO EL FUTURO</p><h2 data-reveal-item>Una nueva forma de atender<br /><span>a tus pacientes.</span></h2>
    <p data-reveal-item>Integra a tu consultorio o clínica una recepcionista virtual siempre disponible que conoce tu forma de trabajar. Menos carga de trabajo para ti y tu equipo, con atención inmediata para tus pacientes.</p>
    <Button data-demo data-reveal-item type="button">Agenda tu demo <Icon icon={ArrowUpRight} size="small" /></Button><small data-reveal-item>Podemos hacerte una demostración personalizada y sin compromiso.</small>
    <hr /><div className={styles.finalBenefits} data-reveal-item>{[['Tu mismo número', Phone], ['Disponibilidad 24/7', Clock3], ['A tu medida', Settings2]].map(([item, IconComponent]) => <span key={item as string}><Icon icon={IconComponent as typeof Phone} size="small" />{item as string}</span>)}</div>
  </Container></Section>
}

export function LandingFooter() {
  return <footer className={styles.footer}><Container>
    <div className={styles.footerGrid}>
      <div><Link href="/" className={styles.brand}><Image src="/logo.png?v=2" alt="" width={28} height={28} />Hello<span>Px</span></Link><p>HelloPx crea tu recepcionista virtual con IA y voz natural para tu consultorio o clínica.</p></div>
      <div><h3>PRODUCTO</h3><Link href="#como">Cómo funciona</Link><Link href="#calculadora">Calculadora</Link><Link href="#faq">FAQ</Link></div>
      <div><h3>LEGAL</h3><Link href="/terms">Términos</Link><Link href="/privacy">Privacidad</Link><Link href="/data-deletion">Eliminación de datos</Link><CookiePreferencesLink /></div>
    </div>
    <div className={styles.footerBottom}><span>© HelloPx · <a href="https://x.com/soychriscampos">Christian Campos</a> · {new Date().getFullYear()}</span><span>Hecho con <b>♥</b> en México</span></div>
  </Container></footer>
}

export function LandingClientEnhancements() { return <><CommercialDemoBooking /><ScrollReveal /><CookieConsent allowAnalytics={process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview'} /></> }

// Secciones heredadas conservadas para revisión futura. La especificación aprobada
// las retira del renderizado, pero sus componentes no se eliminan.
export function StatementSection() {
  return <Section className={styles.legacyStatement}><Container><h2>Integra al <i>team</i> de tu consultorio o clínica a un asistente disponible <span>24/7</span>.</h2></Container></Section>
}

export function AudioPreviewSection() {
  return <Section className={styles.legacyAudio}><Container><SectionHeading eyebrow="ESCUCHA A HELLOPX EN ACCIÓN" title="Descubre cómo sería hablar con el asistente." tone="inverse" /><p>Vista previa heredada sin audio cargado. La demostración funcional está en el hero.</p></Container></Section>
}
