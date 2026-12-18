import { fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'

import en from '@/messages/en.json'

import { LocaleSwitch } from './LocaleSwitch'

// The switch reads the current path and query to preserve them.
const searchParams = new URLSearchParams()
vi.mock('next/navigation', () => ({
  usePathname: () => '/works',
  useSearchParams: () => searchParams,
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
}))

function renderSwitch(locale: 'en' | 'zh-TW') {
  return render(
    <NextIntlClientProvider locale={locale} messages={en}>
      <LocaleSwitch />
    </NextIntlClientProvider>,
  )
}

describe('LocaleSwitch', () => {
  it('renders exactly two options', () => {
    renderSwitch('en')
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('from English, links zh-TW to the prefixed path and marks English current', () => {
    renderSwitch('en')
    expect(screen.getByRole('link', { name: 'EN' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('link', { name: '中文' })).toHaveAttribute('href', '/zh-TW/works')
  })

  it('from zh-TW, links English to the unprefixed path', () => {
    renderSwitch('zh-TW')
    expect(screen.getByRole('link', { name: 'EN' })).toHaveAttribute('href', '/works')
    expect(screen.getByRole('link', { name: '中文' })).toHaveAttribute('aria-current', 'true')
  })

  it('carries the query string across the switch', () => {
    searchParams.set('industry', 'saas')
    renderSwitch('en')
    expect(screen.getByRole('link', { name: '中文' })).toHaveAttribute(
      'href',
      '/zh-TW/works?industry=saas',
    )
    searchParams.delete('industry')
  })

  it('writes NEXT_LOCALE on click once consent was given', () => {
    window.localStorage.setItem('aura-consent', 'accepted')
    renderSwitch('en')
    fireEvent.click(screen.getByRole('link', { name: '中文' }))
    expect(document.cookie).toContain('NEXT_LOCALE=zh-TW')
    window.localStorage.clear()
  })

  it('writes no cookie on click without consent', () => {
    for (const part of document.cookie.split(';')) {
      const name = part.split('=')[0]?.trim()
      if (name) document.cookie = `${name}=; path=/; max-age=0`
    }
    renderSwitch('en')
    fireEvent.click(screen.getByRole('link', { name: '中文' }))
    expect(document.cookie).not.toContain('NEXT_LOCALE')
  })
})
