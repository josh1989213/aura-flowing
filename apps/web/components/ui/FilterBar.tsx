/**
 * Filter chips for /works. The selected industry is written to the URL
 * (`?industry=saas`) so the state is shareable and indexable
 * (design-system/pages/works.md). Values are stable slugs; only the label
 * text is localized.
 */
export type FilterOption = { value: string; label: string }

type FilterBarProps = {
  options: FilterOption[]
  /** Currently selected industry slug, or null for "All". */
  selected: string | null
  /** Base path for the links, e.g. "/works". */
  basePath: string
}

export function FilterBar({ options, selected, basePath }: FilterBarProps) {
  const chip = (active: boolean) =>
    [
      'inline-flex min-h-[44px] items-center px-4 font-mono text-[0.75rem] uppercase tracking-[0.16em]',
      'transition-colors duration-200 ease-[var(--ease-enter)] motion-permeate',
      active
        ? 'bg-indigo-800 text-ink-100'
        : 'text-ink-300 hover:text-indigo-300',
    ].join(' ')

  return (
    <ul aria-label="Filter by industry" className="flex flex-wrap items-center gap-2">
      <li>
        <a href={basePath} className={chip(selected === null)} aria-current={selected === null ? 'true' : undefined}>
          {options[0]?.label}
        </a>
      </li>
      {options.slice(1).map((option) => (
        <li key={option.value}>
          <a
            href={`${basePath}?industry=${option.value}`}
            className={chip(selected === option.value)}
            aria-current={selected === option.value ? 'true' : undefined}
          >
            {option.label}
          </a>
        </li>
      ))}
    </ul>
  )
}
