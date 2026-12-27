import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MakerSignature } from './MakerSignature'

const COPY = {
  makerLabel: 'The Maker',
  makerTitle: 'I treat the web as a canvas.',
  makerLead: 'Lead copy.',
  makerAiLead: 'AI lead copy.',
  makerCaption: '1989 / TAIPEI',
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

  it('plays the silent portrait once without looping after all five strokes are opened', () => {
    render(<MakerSignature t={COPY} />)

    for (const button of strokeButtons()) {
      fireEvent.click(button)
    }

    const video = document.querySelector('video')
    expect(video).not.toBeNull()
    expect(video).not.toHaveAttribute('loop')
    expect(video?.muted ?? false).toBe(true)
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: COPY.makerReplay }))
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2)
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
    expect(screen.queryByRole('button', { name: COPY.makerReplay })).not.toBeInTheDocument()
  })
})
