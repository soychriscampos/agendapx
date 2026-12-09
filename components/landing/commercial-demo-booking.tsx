'use client'

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import Image from 'next/image'
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react'
import { addLocalDays, getDateTimeInTimezone } from '@/lib/agenda/timezone'
import { loadDemoAvailability, requestDemoBooking, type BookingLead } from '@/app/demo-booking/actions'
import { Button } from './ui'
import styles from './commercial-demo-booking.module.css'
import { trackCommercialEvent } from '@/lib/analytics/commercial-events'

const timezone = 'America/Mazatlan'
const emptyLead = { fullName: '', specialty: '', whatsapp: '', email: '', cityState: '', startAt: '', website: '', formStartedAt: 0, privacyAccepted: false }
type Slot = { startAt: string; endAt: string }

function mazatlanDate(date = new Date()) { return getDateTimeInTimezone(timezone, date).date }
function monthOf(date: string) { return date.slice(0, 7) }
function monthStart(month: string) { return `${month}-01` }
function monthEnd(month: string) {
  const [year, number] = month.split('-').map(Number)
  return `${String(year).padStart(4, '0')}-${String(number).padStart(2, '0')}-${String(new Date(Date.UTC(year, number, 0)).getUTCDate()).padStart(2, '0')}`
}
function dateLabel(date: string) {
  const label = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${date}T12:00:00Z`))
  return label.charAt(0).toLocaleUpperCase('es-MX') + label.slice(1)
}
function timeLabel(instant: string) {
  return new Intl.DateTimeFormat('es-MX', { timeZone: timezone, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(instant))
}

export default function CommercialDemoBooking() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const firstInputRef = useRef<HTMLInputElement>(null)
  const stepTitleRef = useRef<HTMLHeadingElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [lead, setLead] = useState<BookingLead>(emptyLead)
  const [month, setMonth] = useState('')
  const [slots, setSlots] = useState<Slot[]>([])
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedSlot, setSelectedSlot] = useState('')
  const [availabilityError, setAvailabilityError] = useState('')
  const [bookingError, setBookingError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [loadedRequestKey, setLoadedRequestKey] = useState('')
  const [successSlot, setSuccessSlot] = useState<Slot | null>(null)
  const [maximumNoticeDays, setMaximumNoticeDays] = useState(31)
  const leadEventSent = useRef(false)

  useEffect(() => {
    const handleOpen = (event: MouseEvent) => {
      const trigger = event.target instanceof Element ? event.target.closest('[data-demo]') : null
      if (!trigger || !dialogRef.current || dialogRef.current.open) return
      event.preventDefault()
      previousFocus.current = trigger as HTMLElement
      const today = mazatlanDate()
      setLead({ ...emptyLead, formStartedAt: Date.now() })
      setStep(1)
      setMonth(monthOf(today))
      setSelectedDate('')
      setSelectedSlot('')
      setSlots([])
      setRefresh((value) => value + 1)
      setSuccessSlot(null)
      leadEventSent.current = false
      setBookingError('')
      setAvailabilityError('')
      setOpen(true)
      dialogRef.current.showModal()
    }
    document.addEventListener('click', handleOpen)
    return () => document.removeEventListener('click', handleOpen)
  }, [])

  useEffect(() => {
    if (!open) return
    if (step === 1) firstInputRef.current?.focus()
    else stepTitleRef.current?.focus()
  }, [open, step])

  useEffect(() => {
    if (!open || step !== 2 || !month) return
    let active = true
    const requestKey = `${month}:${refresh}`
    const from = monthStart(month)
    const to = monthEnd(month)
    loadDemoAvailability(from, to).then((result) => {
      if (!active) return
      if (!result.ok) {
        setAvailabilityError(result.message)
        setSlots([])
        setLoadedRequestKey(requestKey)
        return
      }
      setAvailabilityError('')
      const today = mazatlanDate()
      const lastAllowedDate = addLocalDays(today, result.settings.maximumNoticeDays)
      const visible = result.slots.filter((slot) => {
        const date = getDateTimeInTimezone(timezone, new Date(slot.startAt)).date
        return date >= today && date <= lastAllowedDate
      })
      setSlots(visible)
      setMaximumNoticeDays(result.settings.maximumNoticeDays)
      setSelectedDate((current) => current && visible.some((slot) => getDateTimeInTimezone(timezone, new Date(slot.startAt)).date === current)
        ? current
        : visible.length ? getDateTimeInTimezone(timezone, new Date(visible[0].startAt)).date : '')
      setLoadedRequestKey(requestKey)
    }).catch(() => {
      if (active) {
        setAvailabilityError('No pudimos consultar los horarios. Intenta de nuevo.')
        setSlots([])
        setLoadedRequestKey(requestKey)
      }
    })
    return () => { active = false }
  }, [open, step, month, refresh])

  const dates = useMemo(() => {
    if (!month) return [] as Array<string | null>
    const first = monthStart(month)
    const [year, monthNumber] = month.split('-').map(Number)
    const count = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
    const offset = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7
    return [...Array<string | null>(offset).fill(null), ...Array.from({ length: count }, (_, index) => addLocalDays(first, index))]
  }, [month])
  const availableDates = useMemo(() => new Set(slots.map((slot) => getDateTimeInTimezone(timezone, new Date(slot.startAt)).date)), [slots])
  const daySlots = slots.filter((slot) => getDateTimeInTimezone(timezone, new Date(slot.startAt)).date === selectedDate)
  const todayMonth = monthOf(mazatlanDate())
  const maxMonth = monthOf(addLocalDays(mazatlanDate(), maximumNoticeDays))
  const loadingAvailability = open && step === 2 && loadedRequestKey !== `${month}:${refresh}`
  const monthText = month ? new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(`${month}-15T12:00:00Z`)) : ''
  const monthTitle = monthText ? monthText.charAt(0).toLocaleUpperCase('es-MX') + monthText.slice(1) : ''

  function closeDialog() { dialogRef.current?.close() }
  function handleClose() {
    setOpen(false)
    previousFocus.current?.focus()
    previousFocus.current = null
  }
  function continueToTimes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return
    setSelectedSlot('')
    setRefresh((value) => value + 1)
    setStep(2)
    trackCommercialEvent('demo_form_step_completed')
  }
  async function submitBooking() {
    if (!selectedSlot || submitting) return
    setSubmitting(true)
    setBookingError('')
    try {
      const result = await requestDemoBooking({ ...lead, startAt: selectedSlot })
      if (result.ok) {
        const slot = { startAt: result.booking.start_at, endAt: result.booking.end_at }
        setSuccessSlot(slot)
        setStep(3)
        if (!leadEventSent.current) {
          leadEventSent.current = true
          trackCommercialEvent('demo_form_step_completed')
          trackCommercialEvent('generate_lead')
        }
        return
      }
      if (result.code === 'SLOT_UNAVAILABLE') {
        setSelectedSlot('')
        setBookingError(result.message)
        setRefresh((value) => value + 1)
        return
      }
      setBookingError(result.message)
    } catch {
      setBookingError('No pudimos enviar la solicitud. Revisa tu conexión e intenta de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  return <dialog
    ref={dialogRef}
    className={styles.dialog}
    aria-labelledby="demo-booking-title"
    onClose={handleClose}
    onClick={(event) => { if (event.target === event.currentTarget) closeDialog() }}
  >
    <div className={styles.panel}>
      <div className={styles.topbar}>
        <span className={styles.wordmark}><Image src="/logo.png?v=2" alt="" width={28} height={28} /><span className={styles.wordmarkText}>Hello<span>Px</span></span></span>
        <button type="button" className={styles.close} onClick={closeDialog} aria-label="Cerrar diálogo"><X size={20} /></button>
      </div>
      {step === 1 && <>
        <p className={styles.eyebrow}>¡AGENDA TU DEMO!</p>
        <h2 ref={stepTitleRef} tabIndex={-1} id="demo-booking-title">Cuéntanos sobre tu consultorio.</h2>
        <p className={styles.intro}>Necesitamos unos datos acerca de ti.</p>
        <form className={styles.form} onSubmit={continueToTimes}>
          <label>Nombre completo<input ref={firstInputRef} autoComplete="name" placeholder="Juan Pérez Pérez" required minLength={2} maxLength={120} value={lead.fullName} onChange={(event) => setLead({ ...lead, fullName: event.target.value })} /></label>
          <label>Especialidad<input autoComplete="organization-title" placeholder="Dermatología" required minLength={2} maxLength={100} value={lead.specialty} onChange={(event) => setLead({ ...lead, specialty: event.target.value })} /></label>
          <label>WhatsApp<input type="tel" autoComplete="tel" inputMode="tel" placeholder="10 dígitos" required minLength={8} maxLength={24} pattern="[+0-9() .-]{8,24}" value={lead.whatsapp} onChange={(event) => setLead({ ...lead, whatsapp: event.target.value })} /></label>
          <label>Correo electrónico<input type="email" autoComplete="email" placeholder="correo@dominio.com" required maxLength={254} value={lead.email} onChange={(event) => setLead({ ...lead, email: event.target.value })} /></label>
          <label>Ciudad y estado<input autoComplete="address-level2" required minLength={2} maxLength={120} value={lead.cityState} onChange={(event) => setLead({ ...lead, cityState: event.target.value })} placeholder="Mazatlán, Sinaloa" /></label>
          <label className={styles.consent}><input type="checkbox" required checked={lead.privacyAccepted} onChange={(event) => setLead({ ...lead, privacyAccepted: event.target.checked })} /> <span>Acepto el <a href="/privacy" target="_blank" rel="noreferrer">Aviso de privacidad</a> y autorizo que HelloPx me contacte sobre esta demostración.</span></label>
          <label className={styles.honeypot} aria-hidden="true">Sitio web<input tabIndex={-1} autoComplete="off" value={lead.website} onChange={(event) => setLead({ ...lead, website: event.target.value })} /></label>
          <Button type="submit" className={styles.submit}>Continuar <ArrowRight size={17} aria-hidden="true" /></Button>
        </form>
      </>}
      {step === 2 && <>
        <button className={styles.back} type="button" onClick={() => setStep(1)}><ArrowLeft size={16} /> Regresar a mis datos</button>
        <p className={styles.eyebrow}>ELIGE UN HORARIO · PASO 2 DE 2</p>
        <h2 ref={stepTitleRef} tabIndex={-1} id="demo-booking-title">¿Cuándo te viene bien?</h2>
        <p className={styles.intro}>Elige un día y una hora disponibles.</p>
        <div className={styles.calendar}>
          <div className={styles.monthNav}><button type="button" aria-label="Mes anterior" disabled={month <= todayMonth} onClick={() => { setSelectedSlot(''); setMonth((value) => addLocalDays(`${value}-01`, -1).slice(0, 7)) }}><ArrowLeft size={18} /></button><div className={styles.monthHeading}><h3>{monthTitle}</h3></div><button type="button" aria-label="Mes siguiente" disabled={month >= maxMonth} onClick={() => { setSelectedSlot(''); setMonth((value) => addLocalDays(`${value}-28`, 10).slice(0, 7)) }}><ArrowRight size={18} /></button></div>
          <div className={styles.days} aria-label="Fechas disponibles">
            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => <span className={styles.dayLabel} key={`${day}-${index}`}>{day}</span>)}
            {dates.map((date, index) => date ? <button
              type="button" key={date} disabled={!availableDates.has(date) || date < mazatlanDate()}
              aria-pressed={selectedDate === date} aria-label={`${dateLabel(date)}${availableDates.has(date) ? ', horarios disponibles' : ', sin horarios disponibles'}`}
              className={selectedDate === date ? styles.selectedDay : undefined}
              onClick={() => { setSelectedDate(date); setSelectedSlot('') }}
            >{Number(date.slice(-2))}</button> : <span key={`empty-${index}`} aria-hidden="true" />)}
          </div>
          <div className={styles.timeList} aria-live="polite">
            {loadingAvailability ? <p className={styles.message}>Consultando disponibilidad…</p>
              : availabilityError ? <div className={styles.error}><p>{availabilityError}</p><button type="button" onClick={() => setRefresh((value) => value + 1)}>Reintentar</button></div>
                : slots.length === 0 ? <p className={styles.message}>No hay horarios disponibles en este mes. Prueba con otro mes.</p>
                  : !selectedDate ? <p className={styles.message}>Selecciona una fecha disponible.</p>
                  : <><h3>{dateLabel(selectedDate)}</h3><div className={styles.times}>{daySlots.map((slot) => <button type="button" key={slot.startAt} aria-pressed={selectedSlot === slot.startAt} className={selectedSlot === slot.startAt ? styles.selectedTime : undefined} onClick={() => { setSelectedSlot(slot.startAt); setBookingError(''); trackCommercialEvent('demo_slot_selected') }}>{timeLabel(slot.startAt)}</button>)}</div></>}
          </div>
        </div>
        {bookingError && <p className={styles.errorText} role="alert">{bookingError}</p>}
        <Button type="button" className={styles.submit} disabled={!selectedSlot || submitting} onClick={submitBooking}>{submitting ? 'Enviando solicitud…' : 'Solicitar demostración'} <ArrowRight size={17} aria-hidden="true" /></Button>
      </>}
      {step === 3 && successSlot && <div className={styles.success}>
        <span className={styles.successIcon}><Check size={25} /></span>
        <p className={styles.eyebrow}>SOLICITUD RECIBIDA</p>
        <h2 ref={stepTitleRef} tabIndex={-1} id="demo-booking-title">Gracias, {lead.fullName.split(' ')[0]}.</h2>
        <p>Recibirás la confirmación de tu demostración próximamente.</p>
        <div className={styles.receipt}><strong>{dateLabel(getDateTimeInTimezone(timezone, new Date(successSlot.startAt)).date)}</strong><span>{timeLabel(successSlot.startAt)} – {timeLabel(successSlot.endAt)}</span><small>Hora de Mazatlán, Sinaloa</small></div>
        <Button type="button" className={styles.submit} onClick={closeDialog}>Listo</Button>
      </div>}
    </div>
  </dialog>
}
