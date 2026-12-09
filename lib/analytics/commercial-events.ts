'use client'

export type CommercialAnalyticsEvent =
  | 'demo_cta_click'
  | 'demo_form_step_completed'
  | 'demo_slot_selected'
  | 'generate_lead'

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown> | unknown[]>
    __hellopxAnalyticsConsent?: boolean
  }
}

export function trackCommercialEvent(event: CommercialAnalyticsEvent) {
  if (typeof window === 'undefined' || !window.__hellopxAnalyticsConsent || !window.dataLayer) return
  window.dataLayer.push({ event })
}
