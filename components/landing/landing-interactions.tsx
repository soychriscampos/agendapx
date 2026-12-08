'use client'

import { useState, type CSSProperties } from 'react'
import { CalendarDays, Calculator, Headset, Phone, PhoneIncoming, UserRoundCheck, UsersRound } from 'lucide-react'
import { Container, Icon, Section, SectionHeading } from './ui'
import styles from './sections.module.css'

const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 })

function ModeSection() {
  const [mode, setMode] = useState<'missed' | 'all'>('missed')
  const missed = mode === 'missed'
  const title = missed ? 'Un respaldo para tu equipo.' : 'Tu recepción telefónica, cubierta.'
  const text = missed
    ? 'Sigue atendiendo las llamadas como siempre. Activa HelloPx cuando estés ocupado, fuera de horario o cuando necesites que entre en acción.'
    : 'Tu recepcionista virtual atiende directamente las llamadas de tus pacientes, mientras tú y tu equipo se concentran en otras responsabilidades.'
  return <Section className={styles.mode}>
    <Container>
      <div className={styles.modeHeading}><SectionHeading eyebrow="SE ADAPTA A TU EQUIPO" title="Tú decides cuándo entra en acción." description="Con o sin recepcionista, HelloPx se adapta a la manera en que atiendes las llamadas de tu consultorio." /></div>
      <div className={styles.segment} role="group" aria-label="Modo de atención" data-reveal data-reveal-delay="240">
        <button type="button" aria-pressed={!missed} onClick={() => setMode('all')}>Todas las llamadas</button>
        <button type="button" aria-pressed={missed} onClick={() => setMode('missed')}>Sólo las que no contestas</button>
      </div>
      <div className={styles.modePanel} data-reveal data-reveal-delay="320">
        <svg className={styles.diagram} viewBox="0 0 430 400" role="img" aria-label={missed ? 'Llamada entrante pasa a tu equipo y, si no contestas, a HelloPx' : 'Llamada entrante pasa a HelloPx y el paciente es atendido'}>
          <defs><marker id="hp-arrow" markerWidth="8" markerHeight="8" refX="6.5" refY="4" orient="auto"><path className={styles.diagramArrow} d="M0 0L8 4L0 8" /></marker></defs>
          <g className={styles.diagramContent} key={mode}>
            <Node x={105} y={8} w={220} h={78} text="Llamada entrante" icon="phone" />
            {missed ? <>
              <Arrow d="M215 86V112" /><Node x={105} y={120} w={220} h={82} text="Tú o tu equipo" icon="team" />
              <path className={styles.diagramConnector} d="M215 202V244M82 244H348" />
              <Label x={112} y={234} text="Si contestas" /><Label x={318} y={234} text="Si no contestas" />
              <Arrow d="M82 244V284" /><Arrow d="M348 244V284" />
              <Node x={10} y={292} w={204} h={86} text="Atiendes al paciente" icon="patient" />
              <Node x={246} y={292} w={174} h={86} text={['Entra tu recepcionista', 'virtual']} blue icon="assistant" />
            </> : <>
              <Arrow d="M215 86V116" /><Node x={85} y={124} w={260} h={96} text="Tu recepcionista virtual" blue icon="assistant" />
              <Arrow d="M215 220V284" /><Node x={85} y={292} w={260} h={86} text="Paciente atendido" icon="patient" />
            </>}
          </g>
        </svg>
        <hr />
        <div className={styles.modeCopy} aria-live="polite"><h3>{title}</h3><p>{text}</p></div>
      </div>
      <div className={styles.modeFoot} data-reveal data-reveal-delay="400"><p><Phone size={17} />Tus pacientes siguen llamando al número de siempre.</p><small>Sujeto a la compatibilidad del servicio de desvío de tu línea telefónica.</small></div>
    </Container>
  </Section>
}

function Node({ x, y, w, h, text, blue = false, icon }: { x: number; y: number; w: number; h: number; text: string | string[]; blue?: boolean; icon: 'phone' | 'team' | 'patient' | 'assistant' }) {
  const iconY = y + (h >= 90 ? 29 : 25)
  const labelY = y + (h >= 90 ? 68 : 57)
  const lines = Array.isArray(text) ? text : [text]
  const IconComponent = icon === 'phone' ? PhoneIncoming : icon === 'team' ? UsersRound : icon === 'patient' ? UserRoundCheck : Headset
  const iconClass = icon === 'patient' ? styles.diagramIconStatus : styles.diagramIcon
  return <g>
    <rect className={blue ? styles.diagramNodeAccent : styles.diagramNode} x={x} y={y} width={w} height={h} rx="12" />
    <IconComponent className={iconClass} x={x + w / 2 - 10} y={iconY - 10} size={20} strokeWidth={1.6} aria-hidden="true" />
    <text className={`${styles.diagramNodeText} ${blue ? styles.diagramNodeTextAccent : ''}`} x={x + w / 2} y={labelY - (lines.length > 1 ? 7 : 0)} textAnchor="middle">{lines.map((line, index) => <tspan key={line} x={x + w / 2} dy={index === 0 ? 0 : 15}>{line}</tspan>)}</text>
  </g>
}
function Arrow({ d }: { d: string }) { return <path className={styles.diagramConnector} d={d} markerEnd="url(#hp-arrow)" /> }
function Label({ x, y, text }: { x: number; y: number; text: string }) { return <text className={styles.diagramLabel} x={x} y={y} textAnchor="middle">{text}</text> }

function CalculatorSection() {
  const [calls, setCalls] = useState(35)
  const [price, setPrice] = useState(1000)
  const [conversion, setConversion] = useState(40)
  const appointments = Math.floor(calls * conversion / 100)
  const revenue = appointments * price
  const controls = [
    { id: 'calls', label: 'Llamadas sin atender al mes', min: 0, max: 100, step: 5, value: calls, set: setCalls, minLabel: '0', maxLabel: '100', output: String(calls) },
    { id: 'price', label: 'Precio de tu consulta', min: 200, max: 2500, step: 100, value: price, set: setPrice, minLabel: '$200', maxLabel: '$2,500', output: currency.format(price) },
    { id: 'conversion', label: 'Posible conversión en citas', min: 0, max: 100, step: 5, value: conversion, set: setConversion, minLabel: '0%', maxLabel: '100%', output: `${conversion}%` },
  ]
  return <Section className={styles.calculator} id="calculadora"><Container className={styles.calcGrid} data-reveal-stagger>
    <div className={styles.calcCopy}><SectionHeading eyebrow="EL VALOR DE CADA LLAMADA" title="¿Cuánto te cuesta no contestar el teléfono?" description="Detrás de una llamada sin atender podría haber un paciente buscando una cita. Utiliza los números de tu consultorio y descubre cuánto podrían representar esas oportunidades al mes." /><div className={styles.calcNote} data-reveal data-reveal-delay="240"><span><Calculator size={21} /></span><div><strong>Los números de tu consultorio.</strong><p>Sin estadísticas genéricas ni ingresos garantizados.</p></div></div></div>
    <div className={styles.calcCard} data-reveal data-reveal-delay="240">
      {controls.map(({ id, label, min, max, step, value, set, minLabel, maxLabel, output }) => <div className={styles.range} key={id}>
        <div className={styles.rangeHeader}><label htmlFor={id}>{label}</label><output htmlFor={id}>{output}</output></div>
        <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(event) => set(Number(event.target.value))} style={{ '--range-fill': `${((value - min) / (max - min)) * 100}%` } as CSSProperties} />
        <div className={styles.rangeEnds}><span>{minLabel}</span><span>{maxLabel}</span></div>
      </div>)}
      <div className={styles.calcResult} aria-live="polite"><p>VALOR MENSUAL POTENCIAL</p><div><strong>{currency.format(revenue)}</strong><span>MXN / mes</span></div><hr /><p className={styles.appointmentCount}><Icon icon={CalendarDays} />{`${appointments} ${appointments === 1 ? 'cita potencial' : 'citas potenciales'} al mes`}</p></div>
      <p className={styles.calcDisclaimer}>Estimación basada en tus propios datos.</p>
    </div>
  </Container></Section>
}

export default function LandingInteractions({ calculatorOnly = false }: { calculatorOnly?: boolean }) {
  return calculatorOnly ? <CalculatorSection /> : <ModeSection />
}
