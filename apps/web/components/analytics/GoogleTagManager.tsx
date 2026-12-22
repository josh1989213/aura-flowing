'use client'

import { useEffect } from 'react'

import {
  analyticsAllowed,
  CONSENT_EVENT,
  getConsent,
  type Consent,
} from '@/lib/consent'

/**
 * Google Tag Manager, loaded only after the visitor accepted.
 *
 * Nothing touches the network before consent: no <script>, no dataLayer.
 * Once accepted, the container is injected exactly once; the consent
 * decision is also pushed to dataLayer so tags inside GTM can condition on
 * it (Consent Mode keys default to denied until the visitor accepts).
 *
 * The container id comes from NEXT_PUBLIC_GTM_ID. When it is unset (local
 * dev, previews) the component renders nothing at all.
 */
export function GoogleTagManager({ containerId }: { containerId?: string }) {
  useEffect(() => {
    if (!containerId) return

    const win = window as Window & { dataLayer?: unknown[] }
    win.dataLayer = win.dataLayer ?? []

    const pushConsent = (value: Consent | null) => {
      const granted = analyticsAllowed(value)
      win.dataLayer?.push({
        event: 'consent_update',
        analytics_storage: granted ? 'granted' : 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      })
    }

    const inject = () => {
      if (document.getElementById('gtm-script')) return
      win.dataLayer?.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
      const script = document.createElement('script')
      script.id = 'gtm-script'
      script.async = true
      script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`
      document.head.appendChild(script)
    }

    const apply = (value: Consent | null) => {
      pushConsent(value)
      if (analyticsAllowed(value)) inject()
    }

    apply(getConsent())

    const onChange = (event: Event) => {
      apply((event as CustomEvent<Consent>).detail ?? null)
    }
    window.addEventListener(CONSENT_EVENT, onChange)
    return () => window.removeEventListener(CONSENT_EVENT, onChange)
  }, [containerId])

  return null
}
