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

  it('uses object-contain on a sumi-900 letterbox so neither poster nor video is cropped', () => {
    const { container } = render(
      <ProjectCardMedia
        posterUrl="/api/media/file/arch-1.svg"
        posterAlt="Architecture Studio"
        videoUrl="/api/media/file/aura-flowing-preview.mp4"
      />,
    )

    const root = container.firstElementChild
    expect(root).toHaveClass('bg-sumi-900')
    expect(container.querySelector('img')).toHaveClass('object-contain')
    expect(container.querySelector('video')).toHaveClass('object-contain')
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

  it('shows pause overlay only when playing on touch device', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('hover: none'),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia

    const { container } = render(
      <ProjectCardMedia
        posterUrl="/api/media/file/arch-1.svg"
        posterAlt="Architecture Studio"
        videoUrl="/api/media/file/aura-flowing-preview.mp4"
      />,
    )

    // Initially not playing, no overlay
    expect(container.querySelector('button[aria-label="暫停預覽"]')).toBeNull()
  })
})
