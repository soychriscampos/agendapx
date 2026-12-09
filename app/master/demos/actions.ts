'use server'

import { revalidatePath } from 'next/cache'

import { requireRole } from '@/lib/auth'
import { getDateTimeInTimezone, localDateTimeToUtc } from '@/lib/agenda/timezone'
import { deliverCommercialDemoEmail, retryCommercialDemoEmail } from '@/lib/commercial-demos/email-delivery'
import {
  CommercialDemoError,
  changeCommercialDemoStatus,
  createCommercialDemoBlock,
  deleteCommercialDemoBlock,
  getCommercialDemoBooking,
  replaceCommercialDemoAvailability,
  rescheduleCommercialDemoBooking,
  sanitizeCommercialDemoEmailError,
  updateCommercialDemoBookingDetails,
  updateCommercialDemoSettings,
} from '@/lib/commercial-demos/domain'
import type { CommercialDemoAvailabilityInput, CommercialDemoSettings } from '@/lib/commercial-demos/domain'
import type { CommercialDemoStatus } from '@/lib/commercial-demos/calendar'
import type { CommercialDemoTransactionalEmailType } from '@/lib/email/commercial-demo-template'

export type DemoActionState = { error?: string; success?: string }
type DemoTask = () => Promise<void>

const timezone = 'America/Mazatlan'
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const dateTimePattern = /^(\d{4}-\d{2}-\d{2})T((?:[01]\d|2[0-3]):[0-5]\d)$/

const domainMessages: Record<string, string> = {
  BOOKING_NOT_FOUND: 'No se encontró la demostración. Actualiza la página e inténtalo de nuevo.',
  BLOCK_NOT_FOUND: 'El bloqueo ya no existe. Actualiza la página.',
  INVALID_STATUS_TRANSITION: 'Ese cambio de estado no está permitido para esta demostración.',
  MEET_LINK_REQUIRED: 'Agrega un enlace válido de Google Meet antes de confirmar.',
  INVALID_MEET_URL: 'Usa un enlace HTTPS de meet.google.com con el formato de código indicado.',
  DEMO_NOT_FINISHED: 'La demostración todavía no termina. Podrás cerrar el resultado después de su horario.',
  SLOT_TAKEN: 'Ese horario ya no está disponible. Elige otro horario.',
  BLOCKED: 'El horario coincide con un bloqueo de disponibilidad.',
  OUTSIDE_AVAILABILITY: 'El horario queda fuera del horario comercial configurado.',
  MINIMUM_NOTICE: 'El horario no respeta la anticipación mínima.',
  MAXIMUM_NOTICE: 'El horario supera el límite de anticipación configurado.',
  INVALID_SLOT_ALIGNMENT: 'El horario no coincide con los intervalos de la agenda comercial.',
  CROSSES_LOCAL_DAY: 'La demostración debe terminar el mismo día local.',
  BOOKING_NOT_RESCHEDULABLE: 'Esta demostración ya no se puede reprogramar.',
  BOOKING_CONFLICT: 'No se puede bloquear un horario que ya tiene una demostración.',
  INVALID_RANGE: 'Revisa la fecha y hora de inicio y término.',
  INVALID_SETTINGS: 'La configuración no es válida o no coincide con el horario semanal.',
  TIMEZONE_HAS_ACTIVE_BOOKINGS: 'No se puede cambiar la zona horaria mientras haya demos futuras.',
  BUFFER_CONFLICTS_WITH_BOOKINGS: 'Ese intervalo crearía conflictos entre demostraciones futuras.',
  INVALID_AVAILABILITY: 'Revisa los días y rangos del horario comercial.',
  AVAILABILITY_OVERLAP: 'Los rangos de un mismo día no pueden traslaparse.',
}

function text(formData: FormData, name: string) {
  const value = formData.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

function requireUuid(value: string, label: string) {
  if (!uuidPattern.test(value)) throw new Error(`El identificador de ${label} no es válido.`)
  return value
}

function requireLocalDateTime(value: string, label: string) {
  const match = dateTimePattern.exec(value)
  if (!match) throw new Error(`Indica una fecha y hora válida para ${label}.`)
  const instant = localDateTimeToUtc(match[1], match[2], timezone)
  const actual = getDateTimeInTimezone(timezone, instant)
  if (actual.date !== match[1] || actual.time !== match[2]) {
    throw new Error(`La hora de ${label} no existe en ${timezone}.`)
  }
  return instant.toISOString()
}

function toFriendlyError(error: unknown) {
  if (error instanceof CommercialDemoError) return domainMessages[error.code] ?? 'No se pudo guardar el cambio. Revisa los datos e inténtalo de nuevo.'
  return error instanceof Error ? error.message : 'Ocurrió un error al guardar. Inténtalo de nuevo.'
}

async function runMasterTask(task: DemoTask, success: string): Promise<DemoActionState> {
  await requireRole('MASTER')
  try {
    await task()
    revalidatePath('/master/demos')
    return { success }
  } catch (error) {
    return { error: toFriendlyError(error) }
  }
}

function isMeetLink(value: string) {
  if (!/^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}(?:\?[A-Za-z0-9._~!$&'()*+,;=:@%/?-]*)?$/.test(value)) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname === 'meet.google.com' && !url.username && !url.password && !url.port
  } catch {
    return false
  }
}

export async function confirmCommercialDemo(_state: DemoActionState, formData: FormData): Promise<DemoActionState> {
  let emailStatus: 'SENT' | 'ALREADY_SENT' | 'IN_PROGRESS' | 'FAILED' | null = null
  const result = await runMasterTask(async () => {
    const bookingId = requireUuid(text(formData, 'booking_id'), 'demostración')
    const meetUrl = text(formData, 'google_meet_url')
    if (!isMeetLink(meetUrl)) throw new Error('Escribe un enlace HTTPS válido de meet.google.com, por ejemplo https://meet.google.com/abc-defg-hij.')
    const booking = await getCommercialDemoBooking(bookingId)
    await updateCommercialDemoBookingDetails({ bookingId, googleMeetUrl: meetUrl, internalNotes: booking.internal_notes })
    const confirmed = await changeCommercialDemoStatus(bookingId, 'CONFIRMED')
    try {
      const emailResult = await deliverCommercialDemoEmail(confirmed.id, 'BOOKING_CONFIRMED')
      emailStatus = emailResult.status
    } catch (error) {
      emailStatus = 'FAILED'
      console.error('[Commercial demo email] No se pudo iniciar la confirmación por correo.', {
        bookingId, error: sanitizeCommercialDemoEmailError(error),
      })
    }
  }, 'Demostración confirmada.')
  if (result.success && emailStatus === 'FAILED') {
    return { success: 'Demostración confirmada. El correo falló y quedó registrado para reintento desde este detalle.' }
  }
  if (result.success && emailStatus === 'IN_PROGRESS') {
    return { success: 'Demostración confirmada. El correo ya tiene un intento de envío en curso.' }
  }
  return result
}

export async function retryCommercialDemoEmailAction(_state: DemoActionState, formData: FormData): Promise<DemoActionState> {
  let emailStatus: 'SENT' | 'ALREADY_SENT' | 'IN_PROGRESS' | 'FAILED' | null = null
  const result = await runMasterTask(async () => {
    const bookingId = requireUuid(text(formData, 'booking_id'), 'demostración')
    const emailType = text(formData, 'email_type') as CommercialDemoTransactionalEmailType
    if (!['BOOKING_RECEIVED', 'BOOKING_ADMIN_NOTIFICATION', 'BOOKING_CONFIRMED'].includes(emailType)) {
      throw new Error('El tipo de correo no se puede reintentar desde este panel.')
    }
    const retry = await retryCommercialDemoEmail(bookingId, emailType)
    emailStatus = retry.status
    if (retry.status === 'FAILED') throw new Error(retry.message ?? 'No se pudo reintentar el correo.')
  }, 'Correo enviado.')
  if (!result.success) return result
  if (emailStatus === 'IN_PROGRESS') return { success: 'Ya hay un intento de envío en curso.' }
  if (emailStatus === 'ALREADY_SENT') return { success: 'Este correo ya se había enviado.' }
  return result
}

export async function changeCommercialDemoStatusAction(_state: DemoActionState, formData: FormData): Promise<DemoActionState> {
  return runMasterTask(async () => {
    const bookingId = requireUuid(text(formData, 'booking_id'), 'demostración')
    const status = text(formData, 'status') as CommercialDemoStatus
    if (!['CANCELLED', 'COMPLETED', 'NO_SHOW', 'CONVERTED', 'NOT_CONVERTED'].includes(status)) {
      throw new Error('El resultado seleccionado no es válido.')
    }
    await changeCommercialDemoStatus(bookingId, status)
  }, 'Estado actualizado.')
}

export async function saveCommercialDemoNotes(_state: DemoActionState, formData: FormData): Promise<DemoActionState> {
  return runMasterTask(async () => {
    const bookingId = requireUuid(text(formData, 'booking_id'), 'demostración')
    const notes = text(formData, 'internal_notes')
    if (notes.length > 4000) throw new Error('Las notas no pueden superar 4,000 caracteres.')
    const booking = await getCommercialDemoBooking(bookingId)
    await updateCommercialDemoBookingDetails({ bookingId, googleMeetUrl: booking.google_meet_url, internalNotes: notes || null })
  }, 'Notas guardadas.')
}

export async function rescheduleCommercialDemo(_state: DemoActionState, formData: FormData): Promise<DemoActionState> {
  return runMasterTask(async () => {
    const bookingId = requireUuid(text(formData, 'booking_id'), 'demostración')
    const startAt = requireLocalDateTime(text(formData, 'start_at'), 'la nueva fecha')
    await rescheduleCommercialDemoBooking(bookingId, startAt)
  }, 'Demostración reprogramada.')
}

export async function createCommercialDemoBlockAction(_state: DemoActionState, formData: FormData): Promise<DemoActionState> {
  return runMasterTask(async () => {
    const startAt = requireLocalDateTime(text(formData, 'start_at'), 'el inicio del bloqueo')
    const endAt = requireLocalDateTime(text(formData, 'end_at'), 'el término del bloqueo')
    if (new Date(startAt) >= new Date(endAt)) throw new Error('El término debe ser posterior al inicio.')
    const reason = text(formData, 'reason')
    if (reason.length > 500) throw new Error('La descripción no puede superar 500 caracteres.')
    await createCommercialDemoBlock({ startAt, endAt, reason: reason || null })
  }, 'Bloqueo creado.')
}

export async function deleteCommercialDemoBlockAction(_state: DemoActionState, formData: FormData): Promise<DemoActionState> {
  return runMasterTask(async () => {
    const blockId = requireUuid(text(formData, 'block_id'), 'bloqueo')
    await deleteCommercialDemoBlock(blockId)
  }, 'Bloqueo eliminado.')
}

export async function updateCommercialDemoSettingsAction(_state: DemoActionState, formData: FormData): Promise<DemoActionState> {
  return runMasterTask(async () => {
    const settings: CommercialDemoSettings = {
      timezone,
      durationMinutes: Number(text(formData, 'duration_minutes')),
      bufferMinutes: Number(text(formData, 'buffer_minutes')),
      minimumNoticeHours: Number(text(formData, 'minimum_notice_hours')),
      maximumNoticeDays: Number(text(formData, 'maximum_notice_days')),
    }
    if (!Number.isInteger(settings.durationMinutes) || settings.durationMinutes < 5 || settings.durationMinutes > 480
      || !Number.isInteger(settings.bufferMinutes) || settings.bufferMinutes < 0 || settings.bufferMinutes > 480
      || !Number.isInteger(settings.minimumNoticeHours) || settings.minimumNoticeHours < 0 || settings.minimumNoticeHours > 8760
      || !Number.isInteger(settings.maximumNoticeDays) || settings.maximumNoticeDays < 1 || settings.maximumNoticeDays > 365
      || settings.minimumNoticeHours > settings.maximumNoticeDays * 24) {
      throw new Error('Revisa la duración, el buffer y los límites de anticipación.')
    }
    await updateCommercialDemoSettings(settings)
  }, 'Configuración guardada.')
}

export async function replaceCommercialDemoAvailabilityAction(_state: DemoActionState, formData: FormData): Promise<DemoActionState> {
  return runMasterTask(async () => {
    const windows: CommercialDemoAvailabilityInput[] = []
    const weekdays = formData.getAll('weekday')
    const starts = formData.getAll('start_local')
    const ends = formData.getAll('end_local')
    const enabled = formData.getAll('is_enabled')
    if (weekdays.length !== starts.length || starts.length !== ends.length || ends.length !== enabled.length) {
      throw new Error('El horario semanal no contiene rangos completos.')
    }
    for (const [index, weekdayValue] of weekdays.entries()) {
      const weekday = Number(weekdayValue)
      const startLocal = typeof starts[index] === 'string' ? starts[index] : ''
      const endLocal = typeof ends[index] === 'string' ? ends[index] : ''
      const isEnabled = enabled[index] === 'true'
      if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7
        || !timePattern.test(startLocal) || !timePattern.test(endLocal) || startLocal >= endLocal) {
        throw new Error('Completa un rango válido para cada día habilitado.')
      }
      windows.push({ weekday, start_local: startLocal, end_local: endLocal, is_enabled: isEnabled })
    }
    await replaceCommercialDemoAvailability(windows)
  }, 'Horario comercial guardado.')
}
