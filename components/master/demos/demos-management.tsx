'use client'

import { useActionState, useState } from 'react'

import {
  changeCommercialDemoStatusAction,
  confirmCommercialDemo,
  createCommercialDemoBlockAction,
  deleteCommercialDemoBlockAction,
  replaceCommercialDemoAvailabilityAction,
  rescheduleCommercialDemo,
  saveCommercialDemoNotes,
  updateCommercialDemoSettingsAction,
} from '@/app/master/demos/actions'
import { DemoActionForm } from '@/components/master/demos/demo-action-form'
import { getDateTimeInTimezone } from '@/lib/agenda/timezone'
import type { CommercialDemoAvailabilityRule } from '@/lib/commercial-demos/calendar'
import type {
  CommercialDemoBlock,
  CommercialDemoBooking,
  CommercialDemoSettings,
} from '@/lib/commercial-demos/domain'

const timezone = 'America/Mazatlan'
const inputClass = 'mt-1 block min-h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-[#17779a] focus:ring-2 focus:ring-[#17779a]/20'
const labelClass = 'block text-xs font-medium text-zinc-700'

function localInputValue(value: string) {
  const parts = getDateTimeInTimezone(timezone, new Date(value))
  return `${parts.date}T${parts.time}`
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: timezone,
  }).format(new Date(value))
}

const weekdays = [
  { id: 1, label: 'Lunes' }, { id: 2, label: 'Martes' }, { id: 3, label: 'Miércoles' },
  { id: 4, label: 'Jueves' }, { id: 5, label: 'Viernes' }, { id: 6, label: 'Sábado' }, { id: 7, label: 'Domingo' },
]

export function DemoBookingManagement({ booking }: { booking: CommercialDemoBooking }) {
  const active = booking.status === 'PENDING' || booking.status === 'CONFIRMED'
  const [notesState, notesAction, notesPending] = useActionState(saveCommercialDemoNotes, {})

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.72fr)]">
      <div className="space-y-6">
        {booking.status === 'PENDING' ? (
          <DemoActionForm action={confirmCommercialDemo} submitLabel="Confirmar demostración" pendingLabel="Confirmando…">
            <input type="hidden" name="booking_id" value={booking.id} />
            <label className={labelClass}>
              Enlace de Google Meet
              <input name="google_meet_url" type="url" placeholder="https://meet.google.com/abc-defg-hij" required className={inputClass} />
              <span className="mt-1 block font-normal text-zinc-500">Debe usar meet.google.com y el código de la reunión.</span>
            </label>
          </DemoActionForm>
        ) : booking.google_meet_url ? (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Google Meet</p>
            <a href={booking.google_meet_url} target="_blank" rel="noreferrer" className="mt-1 inline-block break-all text-sm font-medium text-[#17779a] underline underline-offset-2">
              {booking.google_meet_url}
            </a>
          </div>
        ) : null}

        {active ? (
          <DemoActionForm action={rescheduleCommercialDemo} submitLabel="Reprogramar" pendingLabel="Reprogramando…" className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <input type="hidden" name="booking_id" value={booking.id} />
            <label className={labelClass}>
              Nueva fecha y hora (Mazatlán)
              <input name="start_at" type="datetime-local" defaultValue={localInputValue(booking.start_at)} required className={inputClass} />
            </label>
          </DemoActionForm>
        ) : null}

        <form action={notesAction} className="space-y-3">
          <input type="hidden" name="booking_id" value={booking.id} />
          <label className={labelClass}>
            Notas internas
            <textarea name="internal_notes" defaultValue={booking.internal_notes ?? ''} rows={4} maxLength={4000} className={`${inputClass} resize-y`} placeholder="Acuerdos, contexto o seguimiento comercial" />
          </label>
          {notesState.error ? <p className="text-sm text-red-700" role="alert">{notesState.error}</p> : null}
          {notesState.success ? <p className="text-sm text-emerald-700" role="status">{notesState.success}</p> : null}
          <button type="submit" disabled={notesPending} className="inline-flex min-h-10 items-center rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a] disabled:cursor-wait disabled:opacity-60">
            {notesPending ? 'Guardando…' : 'Guardar notas'}
          </button>
        </form>
      </div>

      <div className="space-y-4">
        {booking.status === 'CONFIRMED' ? (
          <div className="flex flex-wrap gap-2">
            <DemoActionForm action={changeCommercialDemoStatusAction} submitLabel="Marcar realizada" pendingLabel="Actualizando…" className="space-y-2">
              <input type="hidden" name="booking_id" value={booking.id} />
              <input type="hidden" name="status" value="COMPLETED" />
            </DemoActionForm>
            <DemoActionForm action={changeCommercialDemoStatusAction} submitLabel="Marcar no asistió" pendingLabel="Actualizando…" buttonClassName="border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 disabled:opacity-60" className="space-y-2">
              <input type="hidden" name="booking_id" value={booking.id} />
              <input type="hidden" name="status" value="NO_SHOW" />
            </DemoActionForm>
          </div>
        ) : null}
        {booking.status === 'COMPLETED' ? (
          <div className="flex flex-wrap gap-2">
            <DemoActionForm action={changeCommercialDemoStatusAction} submitLabel="Registrar conversión" pendingLabel="Guardando…" className="space-y-2">
              <input type="hidden" name="booking_id" value={booking.id} />
              <input type="hidden" name="status" value="CONVERTED" />
            </DemoActionForm>
            <DemoActionForm action={changeCommercialDemoStatusAction} submitLabel="No se convirtió" pendingLabel="Guardando…" buttonClassName="border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 disabled:opacity-60" className="space-y-2">
              <input type="hidden" name="booking_id" value={booking.id} />
              <input type="hidden" name="status" value="NOT_CONVERTED" />
            </DemoActionForm>
          </div>
        ) : null}
        {active ? (
          <DemoActionForm action={changeCommercialDemoStatusAction} submitLabel="Cancelar demostración" pendingLabel="Cancelando…" buttonClassName="border border-red-200 bg-white text-red-700 hover:bg-red-50 disabled:opacity-60" className="space-y-2">
            <input type="hidden" name="booking_id" value={booking.id} />
            <input type="hidden" name="status" value="CANCELLED" />
          </DemoActionForm>
        ) : null}
        {!active && booking.status !== 'COMPLETED' ? (
          <p className="text-sm text-zinc-500">Esta demostración ya tiene un resultado final.</p>
        ) : null}
      </div>
    </div>
  )
}

type WindowDraft = { weekday: number; start_local: string; end_local: string; is_enabled: boolean }

export function DemoAvailabilityForm({ rules }: { rules: CommercialDemoAvailabilityRule[] }) {
  const [windows, setWindows] = useState<WindowDraft[]>(() => rules.map((rule) => ({ ...rule })))
  const [state, action, pending] = useActionState(replaceCommercialDemoAvailabilityAction, {})

  function updateWindow(index: number, patch: Partial<WindowDraft>) {
    setWindows((current) => current.map((window, row) => row === index ? { ...window, ...patch } : window))
  }

  return (
    <form action={action} className="space-y-4">
      {windows.length ? (
        <div className="space-y-3">
          {windows.map((window, index) => (
            <div key={`${window.weekday}-${index}`} className="grid gap-2 rounded-lg border border-zinc-200 p-3 sm:grid-cols-[1fr_1fr_1fr_auto_auto] sm:items-end">
              <label className={labelClass}>
                Día
                <select name="weekday" value={window.weekday} onChange={(event) => updateWindow(index, { weekday: Number(event.target.value) })} className={inputClass}>
                  {weekdays.map((day) => <option key={day.id} value={day.id}>{day.label}</option>)}
                </select>
              </label>
              <label className={labelClass}>
                Desde
                <input name="start_local" type="time" value={window.start_local.slice(0, 5)} onChange={(event) => updateWindow(index, { start_local: event.target.value })} required={window.is_enabled} className={inputClass} />
              </label>
              <label className={labelClass}>
                Hasta
                <input name="end_local" type="time" value={window.end_local.slice(0, 5)} onChange={(event) => updateWindow(index, { end_local: event.target.value })} required={window.is_enabled} className={inputClass} />
              </label>
              <label className={labelClass}>
                Disponibilidad
                <select name="is_enabled" value={window.is_enabled ? 'true' : 'false'} onChange={(event) => updateWindow(index, { is_enabled: event.target.value === 'true' })} className={inputClass}>
                  <option value="true">Activo</option>
                  <option value="false">Cerrado</option>
                </select>
              </label>
              <button type="button" onClick={() => setWindows((current) => current.filter((_, row) => row !== index))} aria-label={`Eliminar rango ${index + 1}`} className="min-h-10 rounded-lg border border-zinc-300 px-3 text-sm text-zinc-700 hover:bg-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a]">
                Quitar
              </button>
            </div>
          ))}
        </div>
      ) : <p className="rounded-lg bg-zinc-50 p-4 text-sm text-zinc-600">No hay días habilitados. Agrega un rango para abrir el horario comercial.</p>}
      <button type="button" onClick={() => setWindows((current) => [...current, { weekday: 1, start_local: '15:00', end_local: '18:00', is_enabled: true }])} className="min-h-10 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a]">
        Agregar rango
      </button>
      {state.error ? <p className="text-sm text-red-700" role="alert">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-emerald-700" role="status">{state.success}</p> : null}
      <button type="submit" disabled={pending} className="ml-2 inline-flex min-h-10 items-center rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-zinc-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a] disabled:cursor-wait disabled:opacity-60">
        {pending ? 'Guardando…' : 'Guardar horario'}
      </button>
    </form>
  )
}

export function DemoSettingsForm({ settings }: { settings: CommercialDemoSettings }) {
  return (
    <DemoActionForm action={updateCommercialDemoSettingsAction} submitLabel="Guardar configuración" pendingLabel="Guardando…">
      <p className="text-sm text-zinc-600">Zona horaria comercial: <strong className="font-semibold text-zinc-900">America/Mazatlan</strong></p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>Duración (minutos)<input name="duration_minutes" type="number" min="5" max="480" step="5" required defaultValue={settings.durationMinutes} className={inputClass} /></label>
        <label className={labelClass}>Separación entre demos (minutos)<input name="buffer_minutes" type="number" min="0" max="480" step="5" required defaultValue={settings.bufferMinutes} className={inputClass} /></label>
        <label className={labelClass}>Anticipación mínima (horas)<input name="minimum_notice_hours" type="number" min="0" max="8760" required defaultValue={settings.minimumNoticeHours} className={inputClass} /></label>
        <label className={labelClass}>Anticipación máxima (días)<input name="maximum_notice_days" type="number" min="1" max="365" required defaultValue={settings.maximumNoticeDays} className={inputClass} /></label>
      </div>
      <p className="text-xs leading-5 text-zinc-500">Los cambios no alteran horarios ya reservados. El sistema rechazará ajustes que creen conflictos con demos futuras.</p>
    </DemoActionForm>
  )
}

export function DemoBlocks({ blocks }: { blocks: CommercialDemoBlock[] }) {
  return (
    <section aria-labelledby="demo-blocks-title" className="rounded-xl border border-zinc-200 bg-white p-5">
      <div>
        <h2 id="demo-blocks-title" className="text-base font-semibold text-zinc-950">Bloqueos de disponibilidad</h2>
        <p className="mt-1 text-sm text-zinc-600">Aparta un periodo para impedir nuevas reservaciones.</p>
      </div>
      <DemoActionForm action={createCommercialDemoBlockAction} submitLabel="Crear bloqueo" pendingLabel="Creando…" className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>Desde (Mazatlán)<input name="start_at" type="datetime-local" required className={inputClass} /></label>
        <label className={labelClass}>Hasta (Mazatlán)<input name="end_at" type="datetime-local" required className={inputClass} /></label>
        <label className={`${labelClass} sm:col-span-2`}>Motivo (opcional)<input name="reason" maxLength={500} className={inputClass} placeholder="Reunión interna, vacaciones…" /></label>
      </DemoActionForm>
      <div className="mt-6 border-t border-zinc-200 pt-4">
        <h3 className="text-sm font-semibold text-zinc-900">Próximos bloqueos</h3>
        {blocks.length ? (
          <ul className="mt-3 divide-y divide-zinc-100">
            {blocks.map((block) => (
              <li key={block.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900">{formatDate(block.start_at)} – {formatDate(block.end_at)}</p>
                  {block.reason ? <p className="mt-0.5 break-words text-xs text-zinc-600">{block.reason}</p> : null}
                </div>
                <DemoActionForm action={deleteCommercialDemoBlockAction} submitLabel="Quitar" pendingLabel="Quitando…" buttonClassName="border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 disabled:opacity-60" className="space-y-2">
                  <input type="hidden" name="block_id" value={block.id} />
                </DemoActionForm>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-zinc-500">No hay bloqueos próximos.</p>}
      </div>
    </section>
  )
}

export function DemoScheduleManagement({
  settings, rules, blocks,
}: {
  settings: CommercialDemoSettings
  rules: CommercialDemoAvailabilityRule[]
  blocks: CommercialDemoBlock[]
}) {
  return (
    <section className="grid gap-5 xl:grid-cols-2">
      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-base font-semibold text-zinc-950">Horario semanal</h2>
        <p className="mt-1 text-sm text-zinc-600">Configura uno o más rangos por día, en hora de Mazatlán.</p>
        <div className="mt-4"><DemoAvailabilityForm rules={rules} /></div>
      </div>
      <div className="space-y-5">
        <section className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="text-base font-semibold text-zinc-950">Reglas de reservación</h2>
          <div className="mt-4"><DemoSettingsForm key={`${settings.durationMinutes}-${settings.bufferMinutes}-${settings.minimumNoticeHours}-${settings.maximumNoticeDays}`} settings={settings} /></div>
        </section>
        <DemoBlocks blocks={blocks} />
      </div>
    </section>
  )
}
