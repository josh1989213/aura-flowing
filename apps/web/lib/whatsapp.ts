/**
 * WhatsApp deep links (design-system/pages/home.md, #cta).
 *
 * `Settings.whatsappNumber` stores only the E.164 digits (886...), so the
 * wa.me URL and the prefilled message are assembled at render time rather
 * than being persisted with URL-encoding baked into the database.
 */
export function whatsappHref(number: string, message?: string): string {
  const digits = number.replace(/\D/g, '')
  const base = `https://wa.me/${digits}`
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}
