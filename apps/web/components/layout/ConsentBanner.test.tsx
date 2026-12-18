import { fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import en from '@/messages/en.json'
import { CONSENT_KEY, LOCALE_COOKIE, setConsent } from '@/lib/consent'

import { ConsentBanner } from './ConsentBanner'

function renderBanner() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <ConsentBanner />
    </NextIntlClientProvider>,
  )
}

function clearCookies() {
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0]?.trim()
    if (name) document.cookie = `${name}=; path=/; max-age=0`
  }
}

describe('ConsentBanner', () => {
  beforeEach(() => {
    window.localStorage.clear()
    clearCookies()
  })

  afterEach(() => {
    window.localStorage.clear()
    clearCookies()
  })

  it('shows when no decision was stored', () => {
    renderBanner()
    expect(screen.getByRole('region', { name: 'Cookie notice' })).toBeInTheDocument()
  })

  it('stays hidden when a decision already exists', () => {
    setConsent('necessary')
    renderBanner()
    expect(screen.queryByRole('region', { name: 'Cookie notice' })).not.toBeInTheDocument()
  })

  it('accepting writes the locale cookie and hides the banner', () => {
    renderBanner()
    fireEvent.click(screen.getByRole('button', { name: 'Accept' }))
    expect(window.localStorage.getItem(CONSENT_KEY)).toBe('accepted')
    expect(document.cookie).toContain(`${LOCALE_COOKIE}=en`)
    expect(screen.queryByRole('region', { name: 'Cookie notice' })).not.toBeInTheDocument()
  })

  it('choosing necessary only stores the decision', () => {
    renderBanner()
    fireEvent.click(screen.getByRole('button', { name: 'Necessary only' }))
    expect(window.localStorage.getItem(CONSENT_KEY)).toBe('necessary')
    expect(document.cookie).not.toContain(LOCALE_COOKIE)
    expect(screen.queryByRole('region', { name: 'Cookie notice' })).not.toBeInTheDocument()
  })
})
