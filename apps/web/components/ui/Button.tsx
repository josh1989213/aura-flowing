import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react'

/**
 * Button — MASTER.md 7.1.
 *
 * Primary is always indigo-800 with ink-100 text (10.79 on paper, AAA).
 * Secondary is transparent with a 1px border whose color depends on the
 * surface: indigo-300 on dark (6.30), indigo-800 on light (10.79). Never
 * sumi-600 as a border: 1.31 on ink is below the 3:1 component threshold.
 *
 * Pass `href` to render an anchor with the same styling (a link inside a
 * button is invalid HTML).
 */
export type ButtonVariant = 'primary' | 'secondary'
export type ButtonSurface = 'dark' | 'light'

type CommonProps = {
  variant?: ButtonVariant
  surface?: ButtonSurface
}

type ButtonProps = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined
  }

type LinkProps = CommonProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string
  }

const BASE = [
  'inline-flex min-h-[44px] items-center justify-center px-6 py-3',
  'font-mono text-[0.8125rem] uppercase tracking-[0.08em]',
  'transition-[background-color,color,transform] duration-200 ease-[var(--ease-enter)]',
  'focus-visible:outline-2 focus-visible:outline-offset-2',
  'disabled:pointer-events-none disabled:opacity-50',
].join(' ')

const VARIANTS: Record<`${ButtonVariant}-${ButtonSurface}`, string> = {
  'primary-dark': 'bg-indigo-800 text-ink-100 hover:bg-indigo-700 focus-visible:outline-indigo-300',
  'primary-light': 'bg-indigo-800 text-ink-100 hover:bg-indigo-700 focus-visible:outline-indigo-800',
  'secondary-dark':
    'border border-indigo-300 text-ink-300 hover:bg-indigo-800 hover:text-ink-100 focus-visible:outline-indigo-300',
  'secondary-light':
    'border border-indigo-800 text-sumi-text hover:bg-indigo-800 hover:text-ink-100 focus-visible:outline-indigo-800',
}

function classes(variant: ButtonVariant, surface: ButtonSurface, className?: string) {
  return [BASE, VARIANTS[`${variant}-${surface}`], className ?? ''].join(' ')
}

export function Button(props: ButtonProps | LinkProps) {
  if ('href' in props && typeof props.href === 'string') {
    const { variant = 'primary', surface = 'dark', className, ...rest } = props
    return <a className={classes(variant, surface, className)} {...rest} />
  }

  const { variant = 'primary', surface = 'dark', className, type = 'button', ...rest } = props
  return <button type={type} className={classes(variant, surface, className)} {...rest} />
}
