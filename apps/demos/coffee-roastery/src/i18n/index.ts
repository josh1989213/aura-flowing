// src/i18n/index.ts
import en from './locales/en.json'
import zhTW from './locales/zh-TW.json'
import es from './locales/es.json'

export const locales = ['en', 'zh-TW', 'es'] as const
export type Locale = (typeof locales)[number]

export type Segment = {
  time: string
  line: string
  guide: string
  axis: 'scenery' | 'coffee' | 'stopped'
}

export type Dictionary = {
  title: string
  backToSite: string
  langLabel: string
  disclaimer: string
  affordanceHint: string
  axisLabels: Record<Segment['axis'], string>
  segments: Segment[]
  visit: {
    title: string
    subtitle: string
    place: string
    addressLine: string
    mapLabel: string
    mapAlt: string
    phoneLabel: string
    phoneDisplay: string
    fictionalTag: string
    note: string
  }
}

export const dictionaries: Record<Locale, Dictionary> = {
  en: en as Dictionary,
  'zh-TW': zhTW as Dictionary,
  es: es as Dictionary,
}

export function isLocale(value: string | null): value is Locale {
  return (locales as readonly string[]).includes(value ?? '')
}

export function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en'
  const param = new URLSearchParams(window.location.search).get('lang')
  return isLocale(param) ? param : 'en'
}

export function setLocaleInUrl(locale: Locale): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  url.searchParams.set('lang', locale)
  window.history.replaceState({}, '', url.toString())
}
