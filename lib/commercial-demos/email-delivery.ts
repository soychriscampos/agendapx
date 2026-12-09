import 'server-only'

import {
  claimCommercialDemoEmailDelivery,
  finishCommercialDemoEmailDelivery,
  getCommercialDemoBooking,
  listCommercialDemoEmailDeliveries,
  sanitizeCommercialDemoEmailError,
  type CommercialDemoEmailType,
} from '@/lib/commercial-demos/domain'
import { renderCommercialDemoEmail, type CommercialDemoTransactionalEmailType } from '@/lib/email/commercial-demo-template'

export type CommercialDemoEmailResult = {
  status: 'SENT' | 'ALREADY_SENT' | 'IN_PROGRESS' | 'FAILED'
  message?: string
}

const idempotencySuffix: Record<CommercialDemoTransactionalEmailType, string> = {
  BOOKING_RECEIVED: 'booking-received',
  BOOKING_ADMIN_NOTIFICATION: 'booking-admin-notification',
  BOOKING_CONFIRMED: 'booking-confirmed',
}

function idempotencyKey(bookingId: string, emailType: CommercialDemoTransactionalEmailType) {
  return `booking/${bookingId}/${idempotencySuffix[emailType]}`
}

function sendFailureMessage(emailType: CommercialDemoTransactionalEmailType) {
  return emailType === 'BOOKING_CONFIRMED'
    ? 'La demostración quedó confirmada, pero no se pudo enviar el correo. El fallo quedó registrado para reintento.'
    : 'La reservación quedó guardada, pero no se pudo enviar el correo. El fallo quedó registrado para reintento.'
}

export async function deliverCommercialDemoEmail(
  bookingId: string,
  emailType: CommercialDemoTransactionalEmailType,
): Promise<CommercialDemoEmailResult> {
  let claim: Awaited<ReturnType<typeof claimCommercialDemoEmailDelivery>>
  try {
    claim = await claimCommercialDemoEmailDelivery({
      bookingId,
      emailType: emailType as CommercialDemoEmailType,
      idempotencyKey: idempotencyKey(bookingId, emailType),
    })
  } catch (error) {
    console.error('[Commercial demo email] No se pudo reclamar el intento.', {
      bookingId, emailType, error: sanitizeCommercialDemoEmailError(error),
    })
    return { status: 'FAILED', message: 'No se pudo iniciar el envío del correo.' }
  }

  if (!claim.claimed) {
    if (claim.alreadySent) return { status: 'ALREADY_SENT' }
    if (claim.inProgress) return { status: 'IN_PROGRESS' }
    return { status: 'FAILED', message: 'No se pudo reclamar el intento de correo.' }
  }

  const attemptToken = claim.attemptToken
  if (!attemptToken) return { status: 'FAILED', message: 'El intento de correo no tiene un token válido.' }

  try {
    const booking = await getCommercialDemoBooking(bookingId)
    const apiKey = process.env.RESEND_API_KEY
    const from = process.env.RESEND_FROM_EMAIL
    if (!apiKey || !from) throw new Error('Falta configurar RESEND_API_KEY o RESEND_FROM_EMAIL.')

    const email = renderCommercialDemoEmail(booking, emailType)
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': claim.resendIdempotencyKey,
      },
      body: JSON.stringify({ from, to: [email.to], subject: email.subject, html: email.html, text: email.text }),
      cache: 'no-store',
    })
    const responseBody: unknown = await response.json().catch(() => null)
    const responseRecord = responseBody && typeof responseBody === 'object' && !Array.isArray(responseBody)
      ? responseBody as Record<string, unknown>
      : {}
    if (!response.ok || typeof responseRecord.id !== 'string') {
      throw new Error(typeof responseRecord.message === 'string' ? responseRecord.message : `Resend respondió HTTP ${response.status}.`)
    }

    await finishCommercialDemoEmailDelivery({
      deliveryId: claim.deliveryId,
      attemptToken,
      success: true,
      providerMessageId: responseRecord.id,
    })
    return { status: 'SENT' }
  } catch (error) {
    const safeError = sanitizeCommercialDemoEmailError(error)
    try {
      await finishCommercialDemoEmailDelivery({
        deliveryId: claim.deliveryId,
        attemptToken,
        success: false,
        error: safeError,
      })
    } catch (finishError) {
      console.error('[Commercial demo email] No se pudo registrar el fallo de entrega.', {
        bookingId, emailType, error: sanitizeCommercialDemoEmailError(finishError),
      })
    }
    console.error('[Commercial demo email] Falló la entrega.', { bookingId, emailType, error: safeError })
    return { status: 'FAILED', message: sendFailureMessage(emailType) }
  }
}

export async function retryCommercialDemoEmail(
  bookingId: string,
  emailType: CommercialDemoTransactionalEmailType,
): Promise<CommercialDemoEmailResult> {
  const booking = await getCommercialDemoBooking(bookingId)
  if (emailType === 'BOOKING_CONFIRMED' && booking.status === 'CANCELLED') {
    return { status: 'FAILED', message: 'No se puede reenviar una confirmación de una demostración cancelada.' }
  }
  const key = idempotencyKey(bookingId, emailType)
  const deliveries = await listCommercialDemoEmailDeliveries(bookingId)
  const latest = deliveries
    .filter((delivery) => delivery.idempotency_key === key)
    .sort((left, right) => right.attempt_number - left.attempt_number)[0]
  if (!latest || latest.status !== 'FAILED') {
    return { status: 'FAILED', message: 'Solo se pueden reintentar entregas registradas como fallidas.' }
  }
  return deliverCommercialDemoEmail(bookingId, emailType)
}
