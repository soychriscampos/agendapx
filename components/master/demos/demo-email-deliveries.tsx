'use client'

import { useActionState } from 'react'
import { retryCommercialDemoEmailAction, type DemoActionState } from '@/app/master/demos/actions'
import type { CommercialDemoEmailType } from '@/lib/commercial-demos/domain'

export type DemoEmailDeliveryRow = {
  email_type: CommercialDemoEmailType
  attempt_number: number
  status: 'PENDING' | 'SENDING' | 'SENT' | 'FAILED'
  sent_at: string | null
  last_error: string | null
  created_at: string
}

const emailLabels: Partial<Record<CommercialDemoEmailType, string>> = {
  BOOKING_RECEIVED: 'Solicitud recibida · prospecto',
  BOOKING_ADMIN_NOTIFICATION: 'Nueva solicitud · administrador',
  BOOKING_CONFIRMED: 'Demostración confirmada · prospecto',
}

const statusLabels = { PENDING: 'Pendiente', SENDING: 'Enviando', SENT: 'Enviado', FAILED: 'Fallido' }

function RetryForm({ bookingId, emailType }: { bookingId: string; emailType: CommercialDemoEmailType }) {
  const [state, action, pending] = useActionState<DemoActionState, FormData>(retryCommercialDemoEmailAction, {})
  return <form action={action} className="mt-3">
    <input type="hidden" name="booking_id" value={bookingId} />
    <input type="hidden" name="email_type" value={emailType} />
    {state.error ? <p className="mb-2 text-xs text-red-700" role="alert">{state.error}</p> : null}
    {state.success ? <p className="mb-2 text-xs text-emerald-700" role="status">{state.success}</p> : null}
    <button type="submit" disabled={pending} className="min-h-9 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a] disabled:cursor-wait disabled:opacity-60">
      {pending ? 'Reintentando…' : 'Reintentar correo'}
    </button>
  </form>
}

export function DemoEmailDeliveries({
  bookingId,
  bookingStatus,
  deliveries,
}: {
  bookingId: string
  bookingStatus: string
  deliveries: DemoEmailDeliveryRow[]
}) {
  const latestByType = new Map<CommercialDemoEmailType, DemoEmailDeliveryRow>()
  for (const delivery of deliveries) {
    if (!emailLabels[delivery.email_type]) continue
    const existing = latestByType.get(delivery.email_type)
    if (!existing || delivery.attempt_number > existing.attempt_number) latestByType.set(delivery.email_type, delivery)
  }
  const latest = [...latestByType.entries()]

  return <section aria-labelledby="email-deliveries-title" className="mt-6 rounded-lg border border-zinc-200 bg-zinc-50/70 p-4">
    <h3 id="email-deliveries-title" className="text-sm font-semibold text-zinc-900">Correos transaccionales</h3>
    {latest.length ? <ul className="mt-3 divide-y divide-zinc-200">
      {latest.map(([emailType, delivery]) => <li key={emailType} className="py-3 first:pt-0 last:pb-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-zinc-800">{emailLabels[emailType]}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${delivery.status === 'SENT' ? 'bg-emerald-50 text-emerald-800' : delivery.status === 'FAILED' ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-800'}`}>{statusLabels[delivery.status]}</span>
        </div>
        <p className="mt-1 text-xs text-zinc-500">Intento {delivery.attempt_number}{delivery.sent_at ? ` · ${new Intl.DateTimeFormat('es-MX', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Mazatlan' }).format(new Date(delivery.sent_at))}` : ''}</p>
        {delivery.status === 'FAILED' && delivery.last_error ? <p className="mt-2 break-words text-xs text-red-700">{delivery.last_error}</p> : null}
        {delivery.status === 'FAILED' && !(emailType === 'BOOKING_CONFIRMED' && bookingStatus === 'CANCELLED')
          ? <RetryForm bookingId={bookingId} emailType={emailType} />
          : null}
      </li>)}
    </ul> : <p className="mt-2 text-sm text-zinc-600">Aún no hay intentos de correo registrados.</p>}
  </section>
}
