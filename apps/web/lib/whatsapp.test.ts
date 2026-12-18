import { describe, expect, it } from 'vitest'

import { whatsappHref } from './whatsapp'

describe('whatsappHref', () => {
  it('builds a bare wa.me link from E.164 digits', () => {
    expect(whatsappHref('886912345678')).toBe('https://wa.me/886912345678')
  })

  it('strips formatting characters', () => {
    expect(whatsappHref('+886 912-345-678')).toBe('https://wa.me/886912345678')
  })

  it('URL-encodes the prefilled message', () => {
    const href = whatsappHref('886912345678', 'Hi, I want a site & motion')
    expect(href).toBe(
      `https://wa.me/886912345678?text=${encodeURIComponent('Hi, I want a site & motion')}`,
    )
  })

  it('omits the query when there is no message', () => {
    expect(whatsappHref('886912345678', '')).not.toContain('?text=')
  })
})
