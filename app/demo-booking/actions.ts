'use server'

import { headers } from 'next/headers'
import { addLocalDays } from '@/lib/agenda/timezone'
import { CommercialDemoError, createCommercialDemoBooking, getCommercialDemoAvailability, sanitizeCommercialDemoEmailError } from '@/lib/commercial-demos/domain'
import { deliverCommercialDemoEmail } from '@/lib/commercial-demos/email-delivery'

const timezone = 'America/Mazatlan'
const privacyNoticeVersion = 'commercial-demo-v1'
const attempts = new Map<string, number[]>()

export type BookingLead = {
  fullName: string
  specialty: string
  whatsapp: string
  email: string
  cityState: string
  startAt: string
  website: string
  formStartedAt: number
  privacyAccepted: boolean
}

function validDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && addLocalDays(value, 0) === value
}

export async function loadDemoAvailability(dateFrom: string, dateTo: string) {
  if (typeof dateFrom !== 'string' || typeof dateTo !== 'string'
    || !validDate(dateFrom) || !validDate(dateTo) || dateTo < dateFrom) {
    return { ok: false as const, message: 'El rango de fechas no es válido.' }
  }
  const span = (Date.parse(`${dateTo}T00:00:00Z`) - Date.parse(`${dateFrom}T00:00:00Z`)) / 86_400_000
  if (span > 31) return { ok: false as const, message: 'Selecciona un rango de hasta 32 días.' }

  try {
    const result = await getCommercialDemoAvailability(dateFrom, dateTo)
    return {
      ok: true as const,
      timezone,
      settings: {
        minimumNoticeHours: result.settings.minimumNoticeHours,
        maximumNoticeDays: result.settings.maximumNoticeDays,
      },
      slots: result.slots,
    }
  } catch {
    return { ok: false as const, message: 'No pudimos consultar los horarios. Intenta de nuevo.' }
  }
}

function validateLead(input: BookingLead) {
  const fullName = input.fullName.trim()
  const specialty = input.specialty.trim()
  const whatsapp = input.whatsapp.trim()
  const email = input.email.trim().toLowerCase()
  const cityState = input.cityState.trim()
  if (fullName.length < 2 || fullName.length > 120) return 'Escribe tu nombre completo.'
  if (specialty.length < 2 || specialty.length > 100) return 'Escribe tu especialidad.'
  if (!/^\+?[0-9()\s.-]{8,24}$/.test(whatsapp) || whatsapp.replace(/\D/g, '').length < 8) return 'Revisa el número de WhatsApp.'
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Revisa el correo electrónico.'
  if (cityState.length < 2 || cityState.length > 120) return 'Escribe tu ciudad y estado.'
  if (!Number.isFinite(input.formStartedAt) || Date.now() - input.formStartedAt < 2500 || Date.now() - input.formStartedAt > 86_400_000) return 'No pudimos validar la solicitud. Recarga la página e intenta de nuevo.'
  if (typeof input.startAt !== 'string' || !Number.isFinite(Date.parse(input.startAt))) return 'Selecciona un horario disponible.'
  return null
}

function rateLimited(key: string) {
  const now = Date.now()
  const recent = (attempts.get(key) ?? []).filter((time) => now - time < 15 * 60_000)
  if (recent.length >= 5) return true
  recent.push(now)
  attempts.set(key, recent)
  if (attempts.size > 5000) {
    for (const [storedKey, values] of attempts) {
      const fresh = values.filter((time) => now - time < 15 * 60_000)
      if (fresh.length) attempts.set(storedKey, fresh)
      else attempts.delete(storedKey)
    }
  }
  return false
}

export async function requestDemoBooking(input: BookingLead) {
  if (!input || typeof input !== 'object') return { ok: false as const, code: 'INVALID_INPUT', message: 'Revisa los datos del formulario.' }
  if (typeof input.fullName !== 'string' || typeof input.specialty !== 'string' || typeof input.whatsapp !== 'string'
    || typeof input.email !== 'string' || typeof input.cityState !== 'string' || typeof input.startAt !== 'string'
    || typeof input.formStartedAt !== 'number' || typeof input.privacyAccepted !== 'boolean') {
    return { ok: false as const, code: 'INVALID_INPUT', message: 'Revisa los datos del formulario.' }
  }
  if (typeof input.website !== 'string' || input.website.trim()) return { ok: false as const, code: 'SPAM', message: 'No pudimos procesar la solicitud. Intenta de nuevo.' }
  if (input.privacyAccepted !== true) return { ok: false as const, code: 'PRIVACY_REQUIRED', message: 'Acepta el aviso de privacidad para continuar.' }
  const invalid = validateLead(input)
  if (invalid) return { ok: false as const, code: 'INVALID_INPUT', message: invalid }

  const requestHeaders = await headers()
  const origin = requestHeaders.get('origin')
  const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host')
  let sameOrigin = false
  try { sameOrigin = Boolean(origin && host && new URL(origin).host === host) } catch { sameOrigin = false }
  if (!sameOrigin) {
    return { ok: false as const, code: 'INVALID_ORIGIN', message: 'No pudimos validar el origen de la solicitud.' }
  }
  const ip = (requestHeaders.get('x-forwarded-for') ?? requestHeaders.get('x-real-ip') ?? 'unknown').split(',')[0].trim()
  if (rateLimited(ip)) return { ok: false as const, code: 'RATE_LIMITED', message: 'Recibimos varias solicitudes. Espera unos minutos e intenta de nuevo.' }

  try {
    const receipt = await createCommercialDemoBooking({
      fullName: input.fullName.trim(), specialty: input.specialty.trim(), cityState: input.cityState.trim(),
      whatsapp: input.whatsapp.trim(), email: input.email.trim().toLowerCase(), startAt: input.startAt,
      privacyAcceptedAt: new Date().toISOString(), privacyNoticeVersion,
    })
    try {
      await Promise.all([
        deliverCommercialDemoEmail(receipt.id, 'BOOKING_RECEIVED'),
        deliverCommercialDemoEmail(receipt.id, 'BOOKING_ADMIN_NOTIFICATION'),
      ])
    } catch (error) {
      console.error('[Commercial demo email] No se pudieron completar las notificaciones.', {
        error: sanitizeCommercialDemoEmailError(error),
      })
    }
    return { ok: true as const, booking: receipt, timezone }
  } catch (error) {
    const code = error instanceof CommercialDemoError ? error.code : 'BOOKING_FAILED'
    if (code === 'SLOT_TAKEN' || code === 'BLOCKED' || code === 'OUTSIDE_AVAILABILITY' || code === 'MINIMUM_NOTICE' || code === 'MAXIMUM_NOTICE' || code === 'INVALID_SLOT_ALIGNMENT') {
      return { ok: false as const, code: 'SLOT_UNAVAILABLE', message: 'Ese horario acaba de ocuparse. Actualizamos la disponibilidad; elige otro.' }
    }
    return { ok: false as const, code: 'BOOKING_FAILED', message: 'No se pudo solicitar la demostración. Intenta de nuevo.' }
  }
}
