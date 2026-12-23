import { slugifyHeading } from '@/components/blog/RichText'

/**
 * Language labels for the codeSample block. Server-safe (no client code) so
 * the RichText renderer stays a server component.
 */
export const LANGUAGE_LABELS: Record<string, string> = {
  ts: 'TypeScript',
  tsx: 'TSX',
  js: 'JavaScript',
  glsl: 'GLSL',
  css: 'CSS',
  json: 'JSON',
  bash: 'Bash',
}

export function languageLabel(language: string | null | undefined): string {
  if (!language) return 'Code'
  return LANGUAGE_LABELS[language] ?? language
}

/** Anchor id for a code block header, kept stable across renders. */
export function codeAnchor(filename: string | null | undefined, fallback: string): string {
  return slugifyHeading(filename ?? fallback) || fallback
}
