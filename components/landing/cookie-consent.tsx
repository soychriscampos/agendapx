'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import Script from 'next/script'
import { trackCommercialEvent } from '@/lib/analytics/commercial-events'
import styles from './cookie-consent.module.css'

const storageKey = 'hellopx:analytics-consent'
const gtmId = 'GTM-KS8WT2LM'
const consentEvent = 'hellopx:cookie-consent-change'
const openPreferencesEvent = 'hellopx:open-cookie-preferences'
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

function updateAnalyticsConsent(accepted: boolean) {
  if (window.__hellopxAnalyticsConsent === accepted) return
  window.__hellopxAnalyticsConsent = accepted
  if (window.dataLayer) {
    window.dataLayer.push(['consent', 'update', {
      analytics_storage: accepted ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    }])
  }
}

export default function CookieConsent({ allowAnalytics }: { allowAnalytics: boolean }) {
  const storedConsent = useSyncExternalStore(subscribeConsent, getConsentSnapshot, () => 'pending')
  const ready = storedConsent !== 'pending'
  const consent: Consent = storedConsent === 'accepted' || storedConsent === 'rejected' ? storedConsent : null
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!ready) return
    updateAnalyticsConsent(allowAnalytics && consent === 'accepted')
  }, [allowAnalytics, consent, ready])

  function savePreference(value: Exclude<Consent, null>) {
    updateAnalyticsConsent(allowAnalytics && value === 'accepted')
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
    const onPreferencesOpen = () => setEditing(true)
    document.addEventListener('click', onCtaClick)
    window.addEventListener(openPreferencesEvent, onPreferencesOpen)
    return () => {
      document.removeEventListener('click', onCtaClick)
      window.removeEventListener(openPreferencesEvent, onPreferencesOpen)
    }
  }, [])

  return <>
    {allowAnalytics && ready && consent === 'accepted' && <Script id="hellopx-gtm" strategy="afterInteractive">
      {`(function(w,d){if(w.__hellopxGtmLoaded)return;w.__hellopxGtmLoaded=true;w.dataLayer=w.dataLayer||[];w.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});var s=d.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id=${gtmId}';d.head.appendChild(s);})(window,document);`}
    </Script>}
    {ready && (consent === null || editing) ? <aside className={styles.banner} aria-label="Uso de cookies" aria-live="polite">
      <div className={styles.copy}>
        <strong>Uso de cookies</strong>
        <p>Utilizamos cookies para el funcionamiento del sitio y, con tu permiso, para conocer cómo lo utilizan nuestros visitantes y mejorar su experiencia.</p>
        <a className={styles.privacyLink} href="/privacy">Aviso de privacidad</a>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.decision} onClick={() => savePreference('rejected')}>Rechazar</button>
        <button type="button" className={styles.decision} onClick={() => savePreference('accepted')}>Aceptar</button>
      </div>
    </aside> : null}
  </>
}
