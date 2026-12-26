import en from './locales/en.json'
import zhTW from './locales/zh-TW.json'
import ja from './locales/ja.json'

export const locales = ['en', 'zh-TW', 'ja'] as const
export type Locale = (typeof locales)[number]

export const dictionaries = { en, 'zh-TW': zhTW, ja }

export const isLocale = (value: string | null): value is Locale =>
  value !== null && (locales as readonly string[]).includes(value)

export const getInitialLocale = (): Locale => {
  const params = new URLSearchParams(window.location.search)
  const lang = params.get('lang')
  return isLocale(lang) ? lang : 'en'
}

export type Dictionary = (typeof dictionaries)[Locale]
