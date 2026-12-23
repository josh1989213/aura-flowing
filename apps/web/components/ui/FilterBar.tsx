/**
 * Filter chips for /works and /inspiration. The selected value is written to
 * the URL (`?industry=saas`, `?stack=gsap`) so the state is shareable and
 * indexable (design-system/pages/works.md, design-system/pages/inspiration.md).
 * Values are stable slugs; only the label text is localized.
 *
 * Links go through next-intl's `Link`, not a plain anchor: `basePath` carries
 * no locale prefix, so an anchor would drop a zh-TW reader back to English.
 */
import { Link } from '@/i18n/navigation'

export type FilterOption = { value: string; label: string }

type FilterBarProps = {
  options: FilterOption[]
  /** Currently selected slug, or null for "All". */
  selected: string | null
  /** Base path for the links, e.g. "/works". */
  basePath: string
  /** Query parameter name. Defaults to "industry". */
  param?: string
  /** Accessible name for the chip list. */
  label?: string
}

export function FilterBar({
  options,
  selected,
  basePath,
  param = 'industry',
  label = 'Filter by industry',
}: FilterBarProps) {
  const chip = (active: boolean) =>
    [
      'inline-flex min-h-[44px] items-center px-4 font-mono text-[0.75rem] uppercase tracking-[0.16em]',
      'transition-colors duration-200 ease-[var(--ease-enter)] motion-permeate',
      active
        ? 'bg-indigo-800 text-ink-100'
        : 'text-ink-300 hover:text-indigo-300',
    ].join(' ')

  return (
    <ul aria-label={label} className="flex flex-wrap items-center gap-2">
      <li>
        <Link
          href={basePath}
          className={chip(selected === null)}
          aria-current={selected === null ? 'true' : undefined}
        >
          {options[0]?.label}
        </Link>
      </li>
      {options.slice(1).map((option) => (
        <li key={option.value}>
          <Link
            href={`${basePath}?${param}=${option.value}`}
            className={chip(selected === option.value)}
            aria-current={selected === option.value ? 'true' : undefined}
          >
            {option.label}
          </Link>
        </li>
      ))}
    </ul>
  )
}
