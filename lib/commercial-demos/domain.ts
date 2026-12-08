import 'server-only'

import { addLocalDays, localDateTimeToUtc } from '@/lib/agenda/timezone'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  listCommercialDemoSlots,
  type CommercialDemoAvailabilityRule,
  type CommercialDemoStatus,
} from '@/lib/commercial-demos/calendar'

export type CommercialDemoSettings = {
  timezone: string
  durationMinutes: number
  bufferMinutes: number
  minimumNoticeHours: number
  maximumNoticeDays: number
}

export type CommercialDemoBooking = {
  id: string
  full_name: string
  specialty: string
  city_state: string
  whatsapp: string
  email: string
  start_at: string
  end_at: string
  status: CommercialDemoStatus
  google_meet_url: string | null
  internal_notes: string | null
  privacy_accepted_at: string
  privacy_notice_version: string
  created_at: string
  updated_at: string
}

export type CommercialDemoBookingReceipt = Pick<CommercialDemoBooking, 'id' | 'start_at' | 'end_at' | 'status'>

export type CommercialDemoBlock = {
  id: string
  start_at: string
  end_at: string
  reason: string | null
  created_at: string
}

export type CommercialDemoEmailType = 'BOOKING_RECEIVED' | 'BOOKING_CONFIRMED' | 'BOOKING_CANCELLED' | 'BOOKING_RESCHEDULED' | 'BOOKING_ADMIN_NOTIFICATION' | 'REMINDER'

export type CommercialDemoEmailDelivery = {
  id: string
  booking_id: string
  email_type: CommercialDemoEmailType
  idempotency_key: string
  resend_idempotency_key: string
  attempt_number: number
  attempt_token: string
  status: 'PENDING' | 'SENDING' | 'SENT' | 'FAILED'
  provider_message_id: string | null
  sent_at: string | null
  last_error: string | null
  created_at: string
  updated_at: string
}

export type CommercialDemoAvailabilityInput = {
  weekday: number
  start_local: string
  end_local: string
  is_enabled?: boolean
}

export type CreateCommercialDemoBookingInput = {
  fullName: string
  specialty: string
  cityState: string
  whatsapp: string
  email: string
  startAt: string
  privacyAcceptedAt: string
  privacyNoticeVersion: string
}

export class CommercialDemoError extends Error {
  constructor(readonly code: string, message = code) {
    super(message)
    this.name = 'CommercialDemoError'
  }
}

function rpcResult<T extends Record<string, unknown>>(value: unknown): T & { ok: boolean; code?: string } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('La respuesta de la operación comercial no es válida.')
  }
  return value as T & { ok: boolean; code?: string }
}

function requireOk<T extends Record<string, unknown>>(value: unknown): T {
  const result = rpcResult<T>(value)
  if (!result.ok) throw new CommercialDemoError(result.code ?? 'COMMERCIAL_DEMO_OPERATION_FAILED')
  return result
}

function mapSettings(row: Record<string, unknown>): CommercialDemoSettings {
  return {
    timezone: String(row.timezone),
    durationMinutes: Number(row.duration_minutes),
    bufferMinutes: Number(row.buffer_minutes),
    minimumNoticeHours: Number(row.minimum_notice_hours),
    maximumNoticeDays: Number(row.maximum_notice_days),
  }
}

export async function getCommercialDemoSettings(): Promise<CommercialDemoSettings> {
  const admin = createAdminClient()
  const { data, error } = await admin.from('commercial_demo_settings').select(
    'timezone, duration_minutes, buffer_minutes, minimum_notice_hours, maximum_notice_days',
  ).eq('singleton', true).single()
  if (error || !data) throw new Error('No se pudo cargar la configuración comercial.')
  return mapSettings(data as unknown as Record<string, unknown>)
}

export async function getCommercialDemoAvailabilityRules(): Promise<CommercialDemoAvailabilityRule[]> {
  const admin = createAdminClient()
  const { data, error } = await admin.from('commercial_demo_availability')
    .select('weekday, start_local, end_local, is_enabled')
    .order('weekday').order('start_local')
  if (error) throw new Error('No se pudo cargar el horario comercial.')
  return (data ?? []) as unknown as CommercialDemoAvailabilityRule[]
}

export async function getCommercialDemoAvailability(dateFrom: string, dateTo: string, now = new Date()) {
  const settings = await getCommercialDemoSettings()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateFrom) || !/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
    throw new Error('El rango de fechas no es válido.')
  }
  const rangeStart = localDateTimeToUtc(dateFrom, '00:00', settings.timezone)
  const rangeEnd = localDateTimeToUtc(addLocalDays(dateTo, 1), '00:00', settings.timezone)
  const admin = createAdminClient()
  const [availabilityQuery, blocksQuery, bookingsQuery] = await Promise.all([
    admin.from('commercial_demo_availability').select('weekday, start_local, end_local, is_enabled').order('weekday').order('start_local'),
    admin.from('commercial_demo_blocks').select('start_at, end_at').lt('start_at', rangeEnd.toISOString()).gt('end_at', rangeStart.toISOString()),
    admin.from('commercial_demo_bookings').select('start_at, end_at, status').in('status', ['PENDING', 'CONFIRMED']).lt('start_at', rangeEnd.toISOString()).gt('end_at', rangeStart.toISOString()),
  ])
  if (availabilityQuery.error || blocksQuery.error || bookingsQuery.error) {
    throw new Error('No se pudo consultar la disponibilidad comercial.')
  }
  const availability = (availabilityQuery.data ?? []) as unknown as CommercialDemoAvailabilityRule[]
  const blocks = (blocksQuery.data ?? []) as unknown as Array<{ start_at: string; end_at: string }>
  const bookings = (bookingsQuery.data ?? []) as unknown as Array<{ start_at: string; end_at: string; status: CommercialDemoStatus }>
  const slots = listCommercialDemoSlots({
    dateFrom, dateTo, timezone: settings.timezone,
    durationMinutes: settings.durationMinutes, bufferMinutes: settings.bufferMinutes,
    minimumNoticeHours: settings.minimumNoticeHours, maximumNoticeDays: settings.maximumNoticeDays,
    availability, blocks, bookings, now,
  })
  return { settings, slots }
}

export async function listCommercialDemoBookings(options: {
  from?: string
  to?: string
  statuses?: CommercialDemoStatus[]
  limit?: number
} = {}): Promise<CommercialDemoBooking[]> {
  const admin = createAdminClient()
  let query = admin.from('commercial_demo_bookings').select('*').order('start_at', { ascending: true }).limit(
    Math.max(1, Math.min(options.limit ?? 500, 2000)),
  )
  if (options.from) query = query.gte('start_at', options.from)
  if (options.to) query = query.lt('start_at', options.to)
  if (options.statuses?.length) query = query.in('status', options.statuses)
  const { data, error } = await query
  if (error) throw new Error('No se pudieron cargar las demostraciones comerciales.')
  return (data ?? []) as unknown as CommercialDemoBooking[]
}

export async function getCommercialDemoBooking(bookingId: string): Promise<CommercialDemoBooking> {
  const admin = createAdminClient()
  const { data, error } = await admin.from('commercial_demo_bookings').select('*').eq('id', bookingId).maybeSingle()
  if (error || !data) throw new CommercialDemoError('BOOKING_NOT_FOUND', 'No se encontró la demostración seleccionada.')
  return data as unknown as CommercialDemoBooking
}

export async function createCommercialDemoBooking(input: CreateCommercialDemoBookingInput): Promise<CommercialDemoBookingReceipt> {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('commercial_demo_create_booking', {
    p_full_name: input.fullName,
    p_specialty: input.specialty,
    p_city_state: input.cityState,
    p_whatsapp: input.whatsapp,
    p_email: input.email,
    p_start_at: input.startAt,
    p_privacy_accepted_at: input.privacyAcceptedAt,
    p_privacy_notice_version: input.privacyNoticeVersion,
  })
  if (error) throw new Error('No se pudo crear la reservación comercial.')
  const result = requireOk<{ booking: CommercialDemoBookingReceipt }>(data)
  return result.booking
}

export async function listCommercialDemoBlocks(from?: string, to?: string): Promise<CommercialDemoBlock[]> {
  const admin = createAdminClient()
  let query = admin.from('commercial_demo_blocks').select('*').order('start_at', { ascending: true })
  if (from) query = query.gte('end_at', from)
  if (to) query = query.lt('start_at', to)
  const { data, error } = await query
  if (error) throw new Error('No se pudieron cargar los bloqueos comerciales.')
  return (data ?? []) as unknown as CommercialDemoBlock[]
}

export async function listCommercialDemoEmailDeliveries(bookingId?: string): Promise<CommercialDemoEmailDelivery[]> {
  const admin = createAdminClient()
  let query = admin.from('commercial_demo_email_deliveries').select('*').order('created_at', { ascending: false }).limit(1000)
  if (bookingId) query = query.eq('booking_id', bookingId)
  const { data, error } = await query
  if (error) throw new Error('No se pudieron cargar los registros de correo comercial.')
  return (data ?? []) as unknown as CommercialDemoEmailDelivery[]
}

export async function createCommercialDemoBlock(input: { startAt: string; endAt: string; reason?: string | null }): Promise<CommercialDemoBlock> {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('commercial_demo_create_block', {
    p_start_at: input.startAt, p_end_at: input.endAt, p_reason: input.reason ?? null,
  })
  if (error) throw new Error('No se pudo crear el bloqueo comercial.')
  return requireOk<{ block: CommercialDemoBlock }>(data).block
}

export async function deleteCommercialDemoBlock(blockId: string) {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('commercial_demo_delete_block', { p_block_id: blockId })
  if (error) throw new Error('No se pudo eliminar el bloqueo comercial.')
  requireOk(data)
}

export async function changeCommercialDemoStatus(bookingId: string, status: CommercialDemoStatus): Promise<CommercialDemoBooking> {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('commercial_demo_change_status', { p_booking_id: bookingId, p_status: status })
  if (error) throw new Error('No se pudo actualizar el estado de la demostración.')
  return requireOk<{ booking: CommercialDemoBooking }>(data).booking
}

export async function updateCommercialDemoBookingDetails(input: {
  bookingId: string
  googleMeetUrl?: string | null
  internalNotes?: string | null
}): Promise<CommercialDemoBooking> {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('commercial_demo_update_booking_details', {
    p_booking_id: input.bookingId,
    p_google_meet_url: input.googleMeetUrl ?? null,
    p_internal_notes: input.internalNotes ?? null,
  })
  if (error) throw new Error('No se pudieron actualizar los datos internos de la demostración.')
  return requireOk<{ booking: CommercialDemoBooking }>(data).booking
}

export async function cancelCommercialDemoBooking(bookingId: string): Promise<CommercialDemoBooking> {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('commercial_demo_cancel_booking', { p_booking_id: bookingId })
  if (error) throw new Error('No se pudo cancelar la demostración.')
  return requireOk<{ booking: CommercialDemoBooking }>(data).booking
}

export async function rescheduleCommercialDemoBooking(bookingId: string, startAt: string): Promise<CommercialDemoBooking> {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('commercial_demo_reschedule_booking', { p_booking_id: bookingId, p_start_at: startAt })
  if (error) throw new Error('No se pudo reprogramar la demostración.')
  return requireOk<{ booking: CommercialDemoBooking }>(data).booking
}

export async function replaceCommercialDemoAvailability(windows: CommercialDemoAvailabilityInput[]) {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('commercial_demo_replace_availability', {
    p_windows: windows.map((window) => ({ ...window, is_enabled: window.is_enabled ?? true })),
  })
  if (error) throw new Error('No se pudo actualizar la disponibilidad comercial.')
  requireOk(data)
}

export async function updateCommercialDemoSettings(settings: CommercialDemoSettings) {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('commercial_demo_update_settings', {
    p_timezone: settings.timezone,
    p_duration_minutes: settings.durationMinutes,
    p_buffer_minutes: settings.bufferMinutes,
    p_minimum_notice_hours: settings.minimumNoticeHours,
    p_maximum_notice_days: settings.maximumNoticeDays,
  })
  if (error) throw new Error('No se pudo actualizar la configuración comercial.')
  requireOk(data)
}

export async function claimCommercialDemoEmailDelivery(input: {
  bookingId: string
  emailType: CommercialDemoEmailType
  idempotencyKey: string
}) {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('commercial_demo_claim_email_delivery', {
    p_booking_id: input.bookingId,
    p_email_type: input.emailType,
    p_idempotency_key: input.idempotencyKey,
  })
  if (error) throw new Error('No se pudo registrar el intento de correo comercial.')
  const result = requireOk<{
    claimed: boolean
    already_sent?: boolean
    in_progress?: boolean
    delivery_id: string
    attempt_number: number
    attempt_token?: string
    resend_idempotency_key: string
  }>(data)
  return {
    claimed: result.claimed,
    alreadySent: result.already_sent,
    inProgress: result.in_progress,
    deliveryId: result.delivery_id,
    attemptNumber: result.attempt_number,
    attemptToken: result.attempt_token,
    resendIdempotencyKey: result.resend_idempotency_key,
  }
}

export async function finishCommercialDemoEmailDelivery(input: {
  deliveryId: string
  attemptToken: string
  success: boolean
  providerMessageId?: string | null
  error?: unknown
}) {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('commercial_demo_finish_email_delivery', {
    p_delivery_id: input.deliveryId,
    p_attempt_token: input.attemptToken,
    p_success: input.success,
    p_provider_message_id: input.providerMessageId ?? null,
    p_error: input.success ? null : sanitizeCommercialDemoEmailError(input.error),
  })
  if (error) throw new Error('No se pudo cerrar el registro de correo comercial.')
  return requireOk<{ delivery_id: string; status: 'SENT' | 'FAILED' }>(data)
}

export function sanitizeCommercialDemoEmailError(value: unknown) {
  return String(value ?? 'Error desconocido')
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '[correo]')
    .replace(/\+?\d[\d\s().-]{6,}\d/g, '[teléfono]')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+/gi, '$1[redactado]')
    .replace(/\b(?:sk|key|token)_[A-Za-z0-9_-]{12,}\b/gi, '[redactado]')
    .replace(/[\r\n\t]+/g, ' ')
    .slice(0, 500)
}
