import type { CommercialDemoBooking } from '@/lib/commercial-demos/domain'

export type CommercialDemoTransactionalEmailType =
  | 'BOOKING_RECEIVED'
  | 'BOOKING_ADMIN_NOTIFICATION'
  | 'BOOKING_CONFIRMED'

type EmailContent = { to: string; subject: string; html: string; text: string }

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'full', timeZone: 'America/Mazatlan',
  }).format(new Date(value))
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('es-MX', {
    hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'America/Mazatlan',
  }).format(new Date(value))
}

function durationMinutes(booking: CommercialDemoBooking) {
  const minutes = (Date.parse(booking.end_at) - Date.parse(booking.start_at)) / 60_000
  if (!Number.isInteger(minutes) || minutes < 1) throw new Error('La duración de la demostración no es válida.')
  return minutes
}

function shell(title: string, content: string) {
  return `<!doctype html><html lang="es"><body style="margin:0;padding:0;background:#f6f8f9;font-family:Arial,Helvetica,sans-serif;color:#18181b"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f8f9"><tr><td align="center" style="padding:36px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;border:1px solid #dce8ec;border-radius:16px;background:#fff"><tr><td style="padding:34px 32px"><p style="margin:0;color:#18181b;font-size:16px;font-weight:700;letter-spacing:-.04em">Hello<span style="color:#258db0">Px</span></p><h1 style="margin:22px 0 0;color:#18181b;font-size:25px;line-height:1.25">${escapeHtml(title)}</h1>${content}<p style="margin:28px 0 0;border-top:1px solid #e4e4e7;padding-top:18px;color:#75868e;font-size:12px;line-height:18px">Este correo fue enviado automáticamente por HelloPx. No responder.</p></td></tr></table></td></tr></table></body></html>`
}

function detailRows(booking: CommercialDemoBooking) {
  const rows: Array<[string, string]> = [
    ['Fecha', formatDate(booking.start_at)],
    ['Horario', `${formatTime(booking.start_at)} – ${formatTime(booking.end_at)}`],
    ['Duración', `${durationMinutes(booking)} minutos`],
  ]
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:22px;border-collapse:collapse;border-top:1px solid #e4e4e7;border-bottom:1px solid #e4e4e7">${rows.map(([label, value]) => `<tr><td style="padding:11px 8px 11px 0;color:#71717a;font-size:14px;vertical-align:top">${escapeHtml(label)}</td><td style="padding:11px 0;color:#18181b;font-size:14px;font-weight:600;text-align:right;vertical-align:top">${escapeHtml(value)}</td></tr>`).join('')}</table>`
}

function paragraph(value: string) {
  return `<p style="margin:14px 0 0;color:#52525b;font-size:15px;line-height:1.6">${value}</p>`
}

function button(url: string, label: string) {
  return `<table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:24px"><tr><td bgcolor="#1d718e" style="border-radius:8px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:13px 19px;color:#fff;font-size:14px;font-weight:700;text-decoration:none">${escapeHtml(label)}</a></td></tr></table>`
}

export function renderCommercialDemoEmail(
  booking: CommercialDemoBooking,
  type: CommercialDemoTransactionalEmailType,
): EmailContent {
  const name = escapeHtml(booking.full_name)
  const duration = durationMinutes(booking)
  const scheduleText = `${formatDate(booking.start_at)}, ${formatTime(booking.start_at)} – ${formatTime(booking.end_at)}`
  const adminScheduleText = `${scheduleText} (hora de Mazatlán, Sinaloa)`

  if (type === 'BOOKING_RECEIVED') {
    return {
      to: booking.email,
      subject: 'Recibimos tu solicitud de demostración · HelloPx',
      text: `Hola, ${booking.full_name}. Gracias por tu interés en HelloPx. Recibimos tu solicitud para el ${scheduleText}. La demostración durará ${duration} minutos. Próximamente recibirás la confirmación y el enlace de Google Meet.`,
      html: shell('Recibimos tu solicitud', `${paragraph(`Hola, ${name}. Gracias por tu interés en HelloPx. Ya recibimos tu solicitud para esta demostración.`)}${detailRows(booking)}${paragraph('Próximamente recibirás la confirmación y el enlace de Google Meet.')}`),
    }
  }

  if (type === 'BOOKING_ADMIN_NOTIFICATION') {
    const appUrl = process.env.APP_URL
    const adminEmail = process.env.COMMERCIAL_DEMO_ADMIN_EMAIL?.trim()
    if (!adminEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
      throw new Error('Falta configurar COMMERCIAL_DEMO_ADMIN_EMAIL con un correo válido.')
    }
    if (!appUrl) throw new Error('Falta configurar APP_URL para enlazar al panel MASTER.')
    const masterUrl = new URL('/master/demos', appUrl)
    masterUrl.searchParams.set('id', booking.id)
    masterUrl.hash = 'details'
    const adminRows: Array<[string, string]> = [
      ['Prospecto', booking.full_name],
      ['Especialidad', booking.specialty],
      ['WhatsApp', booking.whatsapp],
      ['Correo', booking.email],
      ['Ciudad y estado', booking.city_state],
      ['Fecha y hora', adminScheduleText],
      ['Duración', `${duration} minutos`],
    ]
    const htmlRows = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:22px;border-collapse:collapse;border-top:1px solid #e4e4e7;border-bottom:1px solid #e4e4e7">${adminRows.map(([label, value]) => `<tr><td style="padding:11px 8px 11px 0;color:#71717a;font-size:14px;vertical-align:top">${escapeHtml(label)}</td><td style="padding:11px 0;color:#18181b;font-size:14px;font-weight:600;text-align:right;vertical-align:top">${escapeHtml(value)}</td></tr>`).join('')}</table>`
    return {
      to: adminEmail,
      subject: 'Nueva solicitud de demostración comercial · HelloPx',
      text: `Nueva solicitud comercial de HelloPx. Prospecto: ${booking.full_name}. Especialidad: ${booking.specialty}. WhatsApp: ${booking.whatsapp}. Correo: ${booking.email}. Ciudad y estado: ${booking.city_state}. Fecha: ${adminScheduleText}. Duración: ${duration} minutos. Gestiona la solicitud: ${masterUrl.toString()}`,
      html: shell('Nueva solicitud de demostración', `${paragraph('Hay una nueva solicitud comercial para HelloPx.')}${htmlRows}${button(masterUrl.toString(), 'Gestionar solicitud en MASTER')}`),
    }
  }

  if (!booking.google_meet_url || booking.status !== 'CONFIRMED') {
    throw new Error('La demostración debe estar confirmada y tener un enlace de Google Meet válido.')
  }
  const meetUrl = new URL(booking.google_meet_url)
  if (meetUrl.protocol !== 'https:' || meetUrl.hostname !== 'meet.google.com' || meetUrl.username || meetUrl.password || meetUrl.port) {
    throw new Error('El enlace de Google Meet no es válido.')
  }
  return {
    to: booking.email,
    subject: 'Tu demostración de HelloPx está confirmada',
    text: `Hola, ${booking.full_name}. Tu demostración de HelloPx está confirmada para el ${scheduleText}. Duración: ${duration} minutos. Accede a Google Meet: ${booking.google_meet_url}`,
    html: shell('Tu demostración está confirmada', `${paragraph(`Hola, ${name}. Tu demostración de HelloPx ya está confirmada.`)}${detailRows(booking)}${button(meetUrl.toString(), 'Entrar a Google Meet')}`),
  }
}
