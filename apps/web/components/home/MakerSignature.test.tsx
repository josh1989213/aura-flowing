import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MakerSignature } from './MakerSignature'

const COPY = {
  makerLabel: 'The Maker',
  makerTitle: 'I treat the web as a canvas.',
  makerLead: 'Lead copy.',
  makerAiLead: 'AI lead copy.',
  makerCaption: '1989 / TAIPEI',
  makerPlay: 'Play portrait',
  makerReplay: 'Play again',
  makerReduced: 'Static portrait shown',
  makerPortraitAlt: 'Portrait of the maker',
  makerStrokes: {
    year: { title: '1989', body: 'Year body.' },
    aquarius: { title: 'Aquarius', body: 'Aquarius body.' },
    cs: { title: 'Computer science', body: 'CS body.' },
    experience: { title: 'Ten years in', body: 'Experience body.' },
    tools: { title: 'The tools', body: 'Tools body.' },
  },
} as const

let reducedMatches = false

beforeEach(() => {
  reducedMatches = false
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('prefers-reduced-motion') ? reducedMatches : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia

  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined)
  HTMLMediaElement.prototype.pause = vi.fn()
})

function strokeButtons() {
  return screen
    .getAllByRole('button')
    .filter((b) => b.hasAttribute('aria-controls'))
}

describe('MakerSignature', () => {
  it('renders the heading, AI argument and five collapsed strokes', () => {
    render(<MakerSignature t={COPY} />)

    expect(screen.getByText(COPY.makerTitle)).toBeInTheDocument()
    expect(screen.getByText(COPY.makerAiLead)).toBeInTheDocument()
    expect(screen.getByText(COPY.makerLead)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: COPY.makerTitle, level: 3 })).toBeInTheDocument()

    const strokes = strokeButtons()
    expect(strokes).toHaveLength(5)
    for (const button of strokes) {
      expect(button).toHaveAttribute('aria-expanded', 'false')
    }
    expect(screen.queryByText(COPY.makerStrokes.year.body)).not.toBeInTheDocument()
  })

  it('reveals a stroke on click and via keyboard, without playing the portrait early', () => {
    render(<MakerSignature t={COPY} />)

    const buttons = strokeButtons()
    fireEvent.click(buttons[0])
    expect(buttons[0]).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(COPY.makerStrokes.year.body)).toBeInTheDocument()
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()

    fireEvent.keyDown(buttons[1], { key: 'Enter' })
    expect(buttons[1]).toHaveAttribute('aria-expanded', 'true')
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()
  })

  it('plays the silent portrait once without looping, then replays the same video element', () => {
    render(<MakerSignature t={COPY} />)

    for (const button of strokeButtons()) {
      fireEvent.click(button)
    }

    const video = document.querySelector('video')
    expect(video).not.toBeNull()
    expect(video).not.toHaveAttribute('loop')
    expect(video?.muted ?? false).toBe(true)
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1)

    // The center replay seal is hidden while playing, and appears after `ended`.
    expect(screen.getAllByRole('button', { name: COPY.makerReplay })).toHaveLength(1)
    fireEvent.ended(video!)
    expect(screen.getAllByRole('button', { name: COPY.makerReplay })).toHaveLength(2)

    Object.defineProperty(video!, 'ended', { configurable: true, value: true })
    fireEvent.click(screen.getAllByRole('button', { name: COPY.makerReplay })[0])
    expect(document.querySelector('video')).toBe(video)
    expect(video!.currentTime).toBe(0)
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2)
  })

  it('keeps the centered replay seal keyboard-operable and hides it on error or reduced motion', () => {
    render(<MakerSignature t={COPY} />)

    for (const button of strokeButtons()) {
      fireEvent.click(button)
    }
    const video = document.querySelector('video')!
    fireEvent.ended(video)

    const buttons = screen.getAllByRole('button', { name: COPY.makerReplay })
    expect(buttons).toHaveLength(2)
    expect(buttons[0]).toContainElement(buttons[0].querySelector('svg'))
    Object.defineProperty(video, 'ended', { configurable: true, value: true })
    fireEvent.keyDown(buttons[0], { key: 'Enter' })
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2)

    fireEvent.error(video)
    expect(screen.queryAllByRole('button', { name: COPY.makerReplay })).toHaveLength(0)
  })

  it('orders the strokes before the portrait on mobile and restores portrait-first on md+', () => {
    const { container } = render(<MakerSignature t={COPY} />)

    const grid = container.querySelector('.grid.grid-cols-1')
    expect(grid).not.toBeNull()
    const children = Array.from(grid!.children)
    expect(children).toHaveLength(2)

    // JSX keeps the portrait first for desktop; CSS order swaps them below 768px.
    expect(children[0].className).toMatch(/\border-2\b/)
    expect(children[0].className).toMatch(/\bmd:order-1\b/)
    expect(children[1].className).toMatch(/\border-1\b/)
    expect(children[1].className).toMatch(/\bmd:order-2\b/)
  })

  it('shows a centered play seal before the strokes are complete and never double-plays on completion', () => {
    render(<MakerSignature t={COPY} />)

    // Center play seal is present before any stroke is opened.
    expect(screen.getByRole('button', { name: COPY.makerPlay })).toContainElement(
      screen.getByRole('button', { name: COPY.makerPlay }).querySelector('svg'),
    )
    expect(screen.queryByRole('button', { name: COPY.makerReplay })).not.toBeInTheDocument()

    const video = document.querySelector('video')
    expect(video).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: COPY.makerPlay }))
    expect(video!.currentTime).toBe(0)
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1)
    // No center seal while playing.
    expect(screen.queryAllByRole('button', { name: COPY.makerPlay })).toHaveLength(0)

    for (const button of strokeButtons()) {
      fireEvent.click(button)
    }
    // Already played manually: completing the strokes must not start a second playback.
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1)
    fireEvent.ended(video!)
    expect(screen.getAllByRole('button', { name: COPY.makerReplay })).toHaveLength(2)
  })

  it('shows all strokes and only the poster under reduced motion', () => {
    reducedMatches = true
    render(<MakerSignature t={COPY} />)

    for (const button of strokeButtons()) {
      expect(button).toHaveAttribute('aria-expanded', 'true')
    }
    expect(screen.getByText(COPY.makerStrokes.tools.body)).toBeInTheDocument()
    expect(document.querySelector('video')).toBeNull()
    expect(screen.getByAltText(COPY.makerPortraitAlt)).toBeInTheDocument()
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()
  })

  it('falls back quietly to the poster when the video errors', () => {
    render(<MakerSignature t={COPY} />)

    for (const button of strokeButtons()) {
      fireEvent.click(button)
    }
    const video = document.querySelector('video')
    expect(video).not.toBeNull()
    fireEvent.error(video!)

    expect(screen.getByAltText(COPY.makerPortraitAlt)).toBeInTheDocument()
    expect(screen.queryAllByRole('button', { name: COPY.makerReplay })).toHaveLength(0)
    expect(screen.queryAllByRole('button', { name: COPY.makerPlay })).toHaveLength(0)
  })
})
