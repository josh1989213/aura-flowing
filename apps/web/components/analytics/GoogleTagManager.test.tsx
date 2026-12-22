'use client'

import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { setConsent } from '@/lib/consent'

import { GoogleTagManager } from './GoogleTagManager'

const CONTAINER = 'GTM-TEST123'

function gtmScripts() {
  return document.querySelectorAll('script[src*="googletagmanager.com/gtm.js"]')
}

describe('GoogleTagManager', () => {
  beforeEach(() => {
    window.localStorage.clear()
    delete (window as Window & { dataLayer?: unknown[] }).dataLayer
  })

  afterEach(() => {
    gtmScripts().forEach((node) => node.remove())
    window.localStorage.clear()
  })

  it('loads nothing before a consent decision', () => {
    render(<GoogleTagManager containerId={CONTAINER} />)
    expect(gtmScripts()).toHaveLength(0)
  })

  it('loads nothing when only necessary storage was allowed', () => {
    setConsent('necessary')
    render(<GoogleTagManager containerId={CONTAINER} />)
    expect(gtmScripts()).toHaveLength(0)
  })

  it('injects the container exactly once after acceptance', () => {
    setConsent('accepted')
    render(<GoogleTagManager containerId={CONTAINER} />)
    expect(gtmScripts()).toHaveLength(1)
    expect(gtmScripts()[0].getAttribute('src')).toContain(CONTAINER)
  })

  it('loads nothing when no container id is configured', () => {
    setConsent('accepted')
    render(<GoogleTagManager />)
    expect(gtmScripts()).toHaveLength(0)
  })
})
