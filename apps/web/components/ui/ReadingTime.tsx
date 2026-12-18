import { readingTime as computeReadingTime } from '@/lib/reading-time'
import { lexicalToPlainText } from '@/components/blog/RichText'

/** Reading time is derived from content on every read, never stored. */
export function ReadingTime({
  content,
  template,
}: {
  content: Parameters<typeof lexicalToPlainText>[0]
  template: (minutes: number) => string
}) {
  const minutes = computeReadingTime(lexicalToPlainText(content))
  return <span className="font-mono text-[0.75rem] text-ink-500">{template(minutes)}</span>
}
