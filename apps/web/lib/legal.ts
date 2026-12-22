/**
 * Legal pages (terms, privacy) shared constants.
 *
 * The section lists are arrays rather than object keys on purpose: JSON
 * objects do not guarantee order, and a legal document whose clauses can
 * reorder between renders is a bug that no test would catch. Arrays keep
 * the reading order explicit and let the page render by mapping over them.
 *
 * The date is the "last updated" line. English shows it as written; zh-TW
 * formats it with Intl so it reads 2026年12月22日 instead of a ISO string.
 */

export const LEGAL_UPDATED_AT = '2026-12-22'

export const TERMS_SECTIONS = [
  'acceptance',
  'services',
  'demos',
  'intellectualProperty',
  'quotations',
  'noWarranty',
  'liability',
  'changes',
  'governingLaw',
  'contact',
] as const

export const PRIVACY_SECTIONS = [
  'who',
  'noAccounts',
  'serverLogs',
  'storage',
  'analytics',
  'thirdParties',
  'retention',
  'rights',
  'children',
  'changes',
  'contact',
] as const

export function formatLegalDate(locale: string, iso: string = LEGAL_UPDATED_AT): string {
  const date = new Date(`${iso}T00:00:00Z`)
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(date)
}
