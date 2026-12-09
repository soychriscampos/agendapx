'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import Script from 'next/script'
import { trackCommercialEvent } from '@/lib/analytics/commercial-events'
import styles from './cookie-consent.module.css'

const storageKey = 'hellopx:analytics-consent'
const gtmId = 'GTM-KS8WT2LM'
const consentEvent = 'hellopx:cookie-consent-change'
type Consent = 'accepted' | 'rejected' | null
let memoryChoice: Consent = null
let memoryChoiceSet = false

function getConsentSnapshot(): Consent | 'pending' {
  if (memoryChoiceSet) return memoryChoice
  try {
    const saved = window.localStorage.getItem(storageKey)
    return saved === 'accepted' || saved === 'rejected' ? saved : null
  } catch {
    return null
  }
}

function subscribeConsent(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== storageKey && event.key !== null) return
    memoryChoice = event.newValue === 'accepted' || event.newValue === 'rejected' ? event.newValue : null
    memoryChoiceSet = event.newValue !== null
    onChange()
  }
  const onLocalChange = () => onChange()
  window.addEventListener('storage', onStorage)
  window.addEventListener(consentEvent, onLocalChange)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(consentEvent, onLocalChange)
  }
}

export default function CookieConsent({ allowAnalytics }: { allowAnalytics: boolean }) {
  const storedConsent = useSyncExternalStore(subscribeConsent, getConsentSnapshot, () => 'pending')
  const ready = storedConsent !== 'pending'
  const consent: Consent = storedConsent === 'accepted' || storedConsent === 'rejected' ? storedConsent : null
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!ready) return
    const accepted = allowAnalytics && consent === 'accepted'
    window.__hellopxAnalyticsConsent = accepted
    if (window.dataLayer) {
      window.dataLayer.push(['consent', 'update', {
        analytics_storage: accepted ? 'granted' : 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      }])
    }
  }, [allowAnalytics, consent, ready])

  function savePreference(value: Exclude<Consent, null>) {
    memoryChoice = value
    memoryChoiceSet = true
    try {
      window.localStorage.setItem(storageKey, value)
    } catch {
      // Keep the choice for this visit even when storage is unavailable.
    }
    window.dispatchEvent(new Event(consentEvent))
    setEditing(false)
  }

  useEffect(() => {
    const onCtaClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest('[data-demo]') : null
      if (target) trackCommercialEvent('demo_cta_click')
    }
    document.addEventListener('click', onCtaClick)
    return () => document.removeEventListener('click', onCtaClick)
  }, [])

  return <>
    {allowAnalytics && ready && consent === 'accepted' && <Script id="hellopx-gtm" strategy="afterInteractive">
      {`(function(w,d){if(w.__hellopxGtmLoaded)return;w.__hellopxGtmLoaded=true;w.dataLayer=w.dataLayer||[];w.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});var s=d.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id=${gtmId}';d.head.appendChild(s);})(window,document);`}
    </Script>}
    {ready && (consent === null || editing) ? <aside className={styles.banner} aria-label="Preferencias de cookies" aria-live="polite">
      <div className={styles.copy}>
        <strong>Tu privacidad importa</strong>
        <p>Usamos tecnologías necesarias para el sitio. Con tu permiso, también medimos el uso de la landing para mejorarla.</p>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.secondary} onClick={() => savePreference('rejected')}>Rechazar estadísticas</button>
        <button type="button" className={styles.primary} onClick={() => savePreference('accepted')}>Aceptar estadísticas</button>
      </div>
    </aside> : ready ? <button className={styles.preferences} type="button" onClick={() => setEditing(true)}>Preferencias de cookies</button> : null}
  </>
}
