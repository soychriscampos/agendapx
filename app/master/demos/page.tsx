import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { logout } from '@/app/actions'
import { DemoBookingManagement, DemoScheduleManagement } from '@/components/master/demos/demos-management'
import { DemoEmailDeliveries, type DemoEmailDeliveryRow } from '@/components/master/demos/demo-email-deliveries'
import { MasterNavigation } from '@/components/master/master-navigation'
import { getDateTimeInTimezone } from '@/lib/agenda/timezone'
import { requireRole } from '@/lib/auth'
import type { CommercialDemoStatus } from '@/lib/commercial-demos/calendar'
import {
  getCommercialDemoAvailabilityRules,
  getCommercialDemoSettings,
  listCommercialDemoBlocks,
  listCommercialDemoBookings,
  listCommercialDemoEmailDeliveries,
} from '@/lib/commercial-demos/domain'
import type { CommercialDemoBooking } from '@/lib/commercial-demos/domain'

const timezone = 'America/Mazatlan'
const inputClass = 'mt-1 block min-h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-[#17779a] focus:ring-2 focus:ring-[#17779a]/20'
const statusOptions: Array<{ value: CommercialDemoStatus; label: string }> = [
  { value: 'PENDING', label: 'Pendiente' },
  { value: 'CONFIRMED', label: 'Confirmada' },
  { value: 'COMPLETED', label: 'Realizada' },
  { value: 'CONVERTED', label: 'Convertida' },
  { value: 'NOT_CONVERTED', label: 'No convertida' },
  { value: 'NO_SHOW', label: 'No asistió' },
  { value: 'CANCELLED', label: 'Cancelada' },
]
const statusLabels = Object.fromEntries(statusOptions.map(({ value, label }) => [value, label])) as Record<CommercialDemoStatus, string>
const statusStyles: Record<CommercialDemoStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-800',
  CONFIRMED: 'bg-sky-50 text-sky-800',
  COMPLETED: 'bg-emerald-50 text-emerald-800',
  CONVERTED: 'bg-[#e8f5f8] text-[#145b73]',
  NOT_CONVERTED: 'bg-zinc-100 text-zinc-700',
  NO_SHOW: 'bg-orange-50 text-orange-800',
  CANCELLED: 'bg-zinc-100 text-zinc-600',
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function single(value: string | string[] | undefined) {
  return typeof value === 'string' ? value : ''
}

function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function localDate(value: string) {
  return getDateTimeInTimezone(timezone, new Date(value)).date
}

function formatDate(value: string, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' }) {
  return new Intl.DateTimeFormat('es-MX', { ...options, timeZone: timezone }).format(new Date(value))
}

function monthKeyFrom(value: string) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? value : getDateTimeInTimezone(timezone, new Date()).date.slice(0, 7)
}

function shiftMonth(monthKey: string, amount: number) {
  const [year, month] = monthKey.split('-').map(Number)
  const shifted = new Date(Date.UTC(year, month - 1 + amount, 1))
  return shifted.toISOString().slice(0, 7)
}

function monthCalendar(monthKey: string, bookings: CommercialDemoBooking[]) {
  const [year, month] = monthKey.split('-').map(Number)
  const first = new Date(Date.UTC(year, month - 1, 1))
  const offset = (first.getUTCDay() + 6) % 7
  const dayCount = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const cellCount = Math.ceil((offset + dayCount) / 7) * 7
  const counts = new Map<string, number>()
  for (const booking of bookings) {
    const key = localDate(booking.start_at)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return Array.from({ length: cellCount }, (_, index) => {
    const day = index - offset + 1
    if (day < 1 || day > dayCount) return null
    const date = `${monthKey}-${String(day).padStart(2, '0')}`
    return { day, date, count: counts.get(date) ?? 0 }
  })
}

function filterHref(filters: { status: string; from: string; to: string; month: string }, overrides: Partial<typeof filters> = {}) {
  const values = { ...filters, ...overrides }
  const query = new URLSearchParams()
  if (values.status) query.set('status', values.status)
  if (values.from) query.set('from', values.from)
  if (values.to) query.set('to', values.to)
  if (values.month) query.set('month', values.month)
  const serialized = query.toString()
  return `/master/demos${serialized ? `?${serialized}` : ''}`
}

function bookingHref(filters: { status: string; from: string; to: string; month: string }, bookingId: string) {
  const base = filterHref(filters)
  return `${base}${base.includes('?') ? '&' : '?'}id=${encodeURIComponent(bookingId)}#details`
}

function StatusBadge({ status }: { status: CommercialDemoStatus }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[status]}`}>{statusLabels[status]}</span>
}

function DemoCalendar({ month, bookings, filters }: {
  month: string
  bookings: CommercialDemoBooking[]
  filters: { status: string; from: string; to: string; month: string }
}) {
  const cells = monthCalendar(month, bookings)
  const monthDate = new Date(`${month}-01T12:00:00.000Z`)
  const monthLabel = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric', timeZone: timezone }).format(monthDate)
  const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

  return (
    <section aria-labelledby="calendar-title" className="rounded-xl border border-zinc-200 bg-white p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 id="calendar-title" className="text-base font-semibold capitalize text-zinc-950">{monthLabel}</h2>
          <p className="mt-1 text-xs text-zinc-500">Horario comercial · Mazatlán</p>
        </div>
        <div className="flex gap-1">
          <Link href={filterHref(filters, { month: shiftMonth(month, -1), from: '', to: '' })} aria-label="Mes anterior" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-300 text-zinc-700 hover:bg-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a]"><ChevronLeft aria-hidden="true" size={17} /></Link>
          <Link href={filterHref(filters, { month: shiftMonth(month, 1), from: '', to: '' })} aria-label="Mes siguiente" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-300 text-zinc-700 hover:bg-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a]"><ChevronRight aria-hidden="true" size={17} /></Link>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-7 text-center text-xs font-medium text-zinc-500">
        {weekdays.map((day) => <div key={day} className="py-2">{day}</div>)}
      </div>
      <div className="grid grid-cols-7 overflow-hidden rounded-lg border-l border-t border-zinc-200">
        {cells.map((cell, index) => cell ? (
          <Link
            key={cell.date}
            href={`${filterHref(filters, { from: cell.date, to: cell.date, month })}#requests`}
            aria-label={`${cell.day} ${monthLabel}${cell.count ? `, ${cell.count} demostraciones` : ', sin demostraciones'}`}
            aria-current={filters.from === cell.date && filters.to === cell.date ? 'date' : undefined}
            className={`flex min-h-[58px] flex-col items-center justify-center gap-1 border-b border-r border-zinc-200 text-sm transition-colors hover:bg-zinc-50 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#17779a] ${filters.from === cell.date && filters.to === cell.date ? 'bg-[#e8f5f8] font-semibold text-[#145b73]' : 'text-zinc-800'}`}
          >
            <span>{cell.day}</span>
            <span className={`h-1.5 rounded-full ${cell.count ? 'min-w-1.5 bg-[#17779a]' : 'w-1.5 bg-transparent'}`} aria-hidden="true" />
          </Link>
        ) : <div key={`empty-${index}`} aria-hidden="true" className="min-h-[58px] border-b border-r border-zinc-200 bg-zinc-50/70" />)}
      </div>
      <p className="mt-3 text-xs text-zinc-500">Los puntos señalan días con demostraciones. Selecciona una fecha para filtrar la lista.</p>
    </section>
  )
}

function ProspectDetails({ booking, emailDeliveries }: { booking: CommercialDemoBooking; emailDeliveries: DemoEmailDeliveryRow[] }) {
  const whatsappDigits = booking.whatsapp.replace(/\D/g, '')
  return (
    <section id="details" aria-labelledby="details-title" className="mt-6 scroll-mt-6 rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <h2 id="details-title" className="text-lg font-semibold text-zinc-950">{booking.full_name}</h2>
          <p className="mt-1 text-sm text-zinc-600">{booking.specialty} · {booking.city_state}</p>
        </div>
        <StatusBadge status={booking.status} />
      </div>
      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Contacto y reservación</h3>
          <dl className="mt-3 grid gap-3 text-sm">
            <div><dt className="text-xs font-medium text-zinc-500">Correo</dt><dd className="mt-0.5 break-all"><a href={`mailto:${booking.email}`} className="text-[#17779a] underline underline-offset-2">{booking.email}</a></dd></div>
            <div><dt className="text-xs font-medium text-zinc-500">WhatsApp</dt><dd className="mt-0.5"><a href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer" className="text-[#17779a] underline underline-offset-2">{booking.whatsapp}</a></dd></div>
            <div><dt className="text-xs font-medium text-zinc-500">Fecha</dt><dd className="mt-0.5">{formatDate(booking.start_at)}</dd></div>
            <div><dt className="text-xs font-medium text-zinc-500">Término</dt><dd className="mt-0.5">{formatDate(booking.end_at, { timeStyle: 'short' })}</dd></div>
          </dl>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Seguimiento comercial</h3>
          <div className="mt-3"><DemoBookingManagement key={`${booking.id}-${booking.start_at}-${booking.status}`} booking={booking} /></div>
        </div>
      </div>
      <DemoEmailDeliveries bookingId={booking.id} bookingStatus={booking.status} deliveries={emailDeliveries} />
    </section>
  )
}

export default async function MasterDemosPage({ searchParams }: { searchParams: SearchParams }) {
  await requireRole('MASTER')
  const query = await searchParams
  const selectedStatus = single(query.status)
  const fromParam = single(query.from)
  const toParam = single(query.to)
  const month = monthKeyFrom(single(query.month))
  const from = isIsoDate(fromParam) ? fromParam : ''
  const to = isIsoDate(toParam) ? toParam : ''
  const validStatus = statusOptions.some((status) => status.value === selectedStatus) ? selectedStatus : ''

  const [allBookings, settings, rules, blocks] = await Promise.all([
    listCommercialDemoBookings({ limit: 2000 }),
    getCommercialDemoSettings(),
    getCommercialDemoAvailabilityRules(),
    listCommercialDemoBlocks(new Date().toISOString()),
  ])
  const metrics = [
    { label: 'Pendientes', value: allBookings.filter((booking) => booking.status === 'PENDING').length },
    { label: 'Confirmadas', value: allBookings.filter((booking) => booking.status === 'CONFIRMED').length },
    { label: 'Realizadas', value: allBookings.filter((booking) => ['COMPLETED', 'CONVERTED', 'NOT_CONVERTED'].includes(booking.status)).length },
    { label: 'Conversiones', value: allBookings.filter((booking) => booking.status === 'CONVERTED').length },
  ]
  const filteredBookings = allBookings.filter((booking) => {
    const date = localDate(booking.start_at)
    return (!validStatus || booking.status === validStatus)
      && (!from || date >= from)
      && (!to || date <= to)
  })
  const selectedId = single(query.id)
  const selected = allBookings.find((booking) => booking.id === selectedId)
  const emailDeliveries = selected ? await listCommercialDemoEmailDeliveries(selected.id) : []
  const safeEmailDeliveries: DemoEmailDeliveryRow[] = emailDeliveries.map((delivery) => ({
    email_type: delivery.email_type,
    attempt_number: delivery.attempt_number,
    status: delivery.status,
    sent_at: delivery.sent_at,
    last_error: delivery.last_error,
    created_at: delivery.created_at,
  }))
  const filters = { status: validStatus, from, to, month }
  const calendarBookings = allBookings.filter((booking) => localDate(booking.start_at).startsWith(month))

  return (
    <main className="min-h-screen bg-zinc-50 px-5 py-8 text-zinc-900 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-[1500px]">
        <header className="flex items-start justify-between gap-6">
          <div>
            <p className="text-sm font-semibold tracking-wide text-zinc-500">HelloPx · MASTER</p>
            <h1 className="mt-2 text-3xl font-semibold text-zinc-950">Demostraciones</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">Administra las solicitudes, agenda comercial y seguimiento de prospectos.</p>
          </div>
          <form action={logout}>
            <button type="submit" className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a]">Cerrar sesión</button>
          </form>
        </header>
        <MasterNavigation active="demos" />

        <section aria-label="Indicadores de demostraciones" className="mt-7 grid grid-cols-2 divide-x divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white sm:grid-cols-4 sm:divide-y-0">
          {metrics.map((metric) => (
            <div key={metric.label} className="px-4 py-4 sm:px-5">
              <p className="text-xs font-medium text-zinc-600">{metric.label}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-950">{metric.value}</p>
            </div>
          ))}
        </section>

        <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
          <DemoCalendar month={month} bookings={calendarBookings} filters={filters} />
          <section aria-labelledby="schedule-title" className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="schedule-title" className="text-base font-semibold text-zinc-950">Horario y disponibilidad</h2>
                <p className="mt-1 text-sm text-zinc-600">Zona horaria: {settings.timezone}</p>
              </div>
              <a href="#schedule-settings" className="shrink-0 text-sm font-medium text-[#17779a] underline underline-offset-2">Editar</a>
            </div>
            <div className="mt-4 divide-y divide-zinc-100">
              {Array.from({ length: 7 }, (_, index) => index + 1).map((weekday) => {
                const dayRules = rules.filter((rule) => rule.weekday === weekday && rule.is_enabled)
                return (
                  <div key={weekday} className="flex items-start justify-between gap-4 py-2.5 text-sm">
                    <span className="font-medium text-zinc-800">{['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][weekday]}</span>
                    <span className="text-right text-zinc-600">{dayRules.length ? dayRules.map((rule) => `${rule.start_local.slice(0, 5)}–${rule.end_local.slice(0, 5)}`).join(', ') : 'Cerrado'}</span>
                  </div>
                )
              })}
            </div>
            <p className="mt-3 text-xs text-zinc-500">{settings.durationMinutes} min por demo · {settings.bufferMinutes} min entre horarios</p>
          </section>
        </div>

        <section id="requests" aria-labelledby="requests-title" className="mt-6 overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="border-b border-zinc-200 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="requests-title" className="text-base font-semibold text-zinc-950">Solicitudes</h2>
                <p className="mt-1 text-sm text-zinc-600">{filteredBookings.length} resultados · zona horaria de Mazatlán</p>
              </div>
              <Link href={filterHref(filters, { status: '', from: '', to: '' })} className="text-sm font-medium text-[#17779a] underline underline-offset-2">Limpiar filtros</Link>
            </div>
            <form className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto] xl:items-end">
              <label className="block text-xs font-medium text-zinc-700">Estado
                <select name="status" defaultValue={validStatus} className={inputClass}>
                  <option value="">Todos</option>
                  {statusOptions.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                </select>
              </label>
              <label className="block text-xs font-medium text-zinc-700">Desde
                <input name="from" type="date" defaultValue={from} className={inputClass} />
              </label>
              <label className="block text-xs font-medium text-zinc-700">Hasta
                <input name="to" type="date" defaultValue={to} className={inputClass} />
              </label>
              <input type="hidden" name="month" value={month} />
              <button type="submit" className="min-h-10 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a]">Aplicar filtros</button>
            </form>
          </div>

          {filteredBookings.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-zinc-50 text-xs font-semibold text-zinc-600">
                  <tr><th className="px-5 py-3">Fecha y hora</th><th className="px-5 py-3">Prospecto</th><th className="px-5 py-3">Especialidad</th><th className="px-5 py-3">Estado</th><th className="px-5 py-3"><span className="sr-only">Detalle</span></th></tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredBookings.map((booking) => (
                    <tr key={booking.id} className={selectedId === booking.id ? 'bg-sky-50/60' : 'hover:bg-zinc-50'}>
                      <td className="whitespace-nowrap px-5 py-4 tabular-nums">{formatDate(booking.start_at)}</td>
                      <td className="px-5 py-4"><span className="font-medium text-zinc-900">{booking.full_name}</span><span className="mt-0.5 block text-xs text-zinc-500">{booking.city_state}</span></td>
                      <td className="px-5 py-4 text-zinc-700">{booking.specialty}</td>
                      <td className="px-5 py-4"><StatusBadge status={booking.status} /></td>
                      <td className="px-5 py-4 text-right"><Link href={bookingHref(filters, booking.id)} className="font-medium text-[#17779a] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a]">Abrir</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-6 py-12 text-center">
              <h3 className="text-sm font-semibold text-zinc-900">No hay solicitudes para estos filtros</h3>
              <p className="mt-1 text-sm text-zinc-600">Cambia el estado o el rango de fechas para revisar otras demostraciones.</p>
            </div>
          )}
        </section>

        {selected ? <ProspectDetails booking={selected} emailDeliveries={safeEmailDeliveries} /> : null}

        <div id="schedule-settings" className="mt-8 scroll-mt-6">
          <h2 className="mb-4 text-xl font-semibold text-zinc-950">Configuración comercial</h2>
          <DemoScheduleManagement settings={settings} rules={rules} blocks={blocks} />
        </div>
      </div>
    </main>
  )
}
