import { addLocalDays, getDateTimeInTimezone, localDateTimeToUtc } from '@/lib/agenda/timezone'

export type CommercialDemoStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CONVERTED' | 'NOT_CONVERTED' | 'CANCELLED' | 'NO_SHOW'

export type CommercialDemoAvailabilityRule = {
  weekday: number
  start_local: string
  end_local: string
  is_enabled: boolean
}

export type CommercialDemoInterval = { start_at: string; end_at: string }
export type CommercialDemoSlot = { startAt: string; endAt: string }

export type CommercialDemoCalendarOptions = {
  dateFrom: string
  dateTo: string
  timezone: string
  durationMinutes: number
  bufferMinutes: number
  minimumNoticeHours: number
  maximumNoticeDays: number
  availability: CommercialDemoAvailabilityRule[]
  bookings: Array<CommercialDemoInterval & { status: CommercialDemoStatus }>
  blocks: CommercialDemoInterval[]
  now?: Date
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_PATTERN = /^(\d{2}):(\d{2})(?::(\d{2}))?$/

function assertDate(value: string, label: string) {
  const match = DATE_PATTERN.exec(value)
  if (!match || addLocalDays(value, 0) !== value) throw new Error(`${label} no es válida.`)
}

function toMinutes(value: string) {
  const match = TIME_PATTERN.exec(value)
  if (!match || Number(match[1]) > 24 || Number(match[2]) > 59
    || (match[3] !== undefined && Number(match[3]) !== 0)) {
    throw new Error('La disponibilidad contiene una hora inválida.')
  }
  return Number(match[1]) * 60 + Number(match[2])
}

function overlaps(start: Date, end: Date, otherStart: Date, otherEnd: Date) {
  return start.getTime() < otherEnd.getTime() && end.getTime() > otherStart.getTime()
}

function localDateFromInstant(instant: Date, timezone: string) {
  return getDateTimeInTimezone(timezone, instant).date
}

export function listCommercialDemoSlots(options: CommercialDemoCalendarOptions): CommercialDemoSlot[] {
  const {
    dateFrom, dateTo, timezone, durationMinutes, bufferMinutes,
    minimumNoticeHours, maximumNoticeDays, availability, bookings, blocks,
    now = new Date(),
  } = options
  assertDate(dateFrom, 'dateFrom')
  assertDate(dateTo, 'dateTo')
  if (dateTo < dateFrom) throw new Error('El rango de fechas no es válido.')
  if (addLocalDays(dateFrom, 31) < dateTo) throw new Error('El rango máximo es de 31 días.')
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0 || durationMinutes > 480) throw new Error('La duración configurada no es válida.')
  if (!Number.isInteger(bufferMinutes) || bufferMinutes < 0 || bufferMinutes > 480) throw new Error('El tiempo entre demostraciones no es válido.')
  if (!Number.isInteger(minimumNoticeHours) || minimumNoticeHours < 0 || minimumNoticeHours > 8760
    || !Number.isInteger(maximumNoticeDays) || maximumNoticeDays < 1 || maximumNoticeDays > 365
    || minimumNoticeHours > maximumNoticeDays * 24) {
    throw new Error('La anticipación configurada no es válida.')
  }

  const localToday = localDateFromInstant(now, timezone)
  const latestDate = addLocalDays(localToday, maximumNoticeDays)
  const earliestInstant = now.getTime() + minimumNoticeHours * 60 * 60 * 1000
  const occupiedBookings = bookings
    .filter((item) => item.status === 'PENDING' || item.status === 'CONFIRMED')
    .map((item) => ({ start: new Date(item.start_at), end: new Date(item.end_at) }))
  const occupiedBlocks = blocks.map((item) => ({ start: new Date(item.start_at), end: new Date(item.end_at) }))
  const slots: CommercialDemoSlot[] = []

  for (let date = dateFrom; date <= dateTo; date = addLocalDays(date, 1)) {
    if (date > latestDate) continue
    const weekday = new Date(`${date}T00:00:00.000Z`).getUTCDay() || 7
    const rules = availability.filter((rule) => rule.is_enabled && rule.weekday === weekday)
    for (const rule of rules) {
      if (!Number.isInteger(rule.weekday) || rule.weekday < 1 || rule.weekday > 7) continue
      if (typeof rule.is_enabled !== 'boolean') continue
      const startMinute = toMinutes(rule.start_local)
      const endMinute = toMinutes(rule.end_local)
      if (startMinute < 0 || startMinute >= 1440 || endMinute <= startMinute || endMinute > 1440) continue
      if (startMinute === 1440 || endMinute > 1440) continue
      const step = durationMinutes + bufferMinutes
      for (let minute = startMinute; minute + durationMinutes <= endMinute; minute += step) {
        const localStart = `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`
        const finish = minute + durationMinutes
        const localEnd = `${String(Math.floor(finish / 60)).padStart(2, '0')}:${String(finish % 60).padStart(2, '0')}`
        const start = localDateTimeToUtc(date, localStart, timezone)
        const end = localDateTimeToUtc(date, localEnd, timezone)
        if (getDateTimeInTimezone(timezone, start).date !== date || getDateTimeInTimezone(timezone, start).time !== localStart) continue
        if (getDateTimeInTimezone(timezone, end).date !== date || getDateTimeInTimezone(timezone, end).time !== localEnd) continue
        if (start.getTime() < earliestInstant) continue
        const buffer = bufferMinutes * 60 * 1000
        if (occupiedBookings.some((item) => overlaps(
          start,
          new Date(end.getTime() + buffer),
          item.start,
          new Date(item.end.getTime() + buffer),
        ))) continue
        if (occupiedBlocks.some((item) => overlaps(start, end, item.start, item.end))) continue
        slots.push({ startAt: start.toISOString(), endAt: end.toISOString() })
      }
    }
  }
  return slots
}
