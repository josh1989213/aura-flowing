import { render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ProjectCardMedia } from './ProjectCardMedia'

beforeEach(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia
})

describe('ProjectCardMedia', () => {
  it('renders only the poster when no videoUrl is given', () => {
    const { container } = render(
      <ProjectCardMedia posterUrl="/api/media/file/arch-1.svg" posterAlt="Architecture Studio" />,
    )

    expect(container.querySelector('img')).toBeInTheDocument()
    expect(container.querySelector('video')).toBeNull()
  })

  it('renders a hidden, not-preloaded video when a videoUrl is given', () => {
    const { container } = render(
      <ProjectCardMedia
        posterUrl="/api/media/file/arch-1.svg"
        posterAlt="Architecture Studio"
        videoUrl="/api/media/file/aura-flowing-preview.mp4"
      />,
    )

    const video = container.querySelector('video')
    expect(video).not.toBeNull()
    expect(video).toHaveAttribute('src', '/api/media/file/aura-flowing-preview.mp4')
    expect(video).toHaveAttribute('preload', 'none')
    expect(video).toHaveAttribute('aria-hidden', 'true')
  })
})
