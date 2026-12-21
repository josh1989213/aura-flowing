import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ProjectCardDetails } from './ProjectCardDetails'

const labels = {
  expand: '展開',
  collapse: '收起',
  design: '設計理念',
  motion: '動態解說',
}

const motionNotes = [
  { action: '移動滑鼠', result: '墨暈場景漂移' },
  { action: '滾動', result: '區段依序繪製' },
]

describe('ProjectCardDetails', () => {
  it('shows the design concept clamped until expanded', () => {
    render(
      <ProjectCardDetails
        designConcept="一句設計理念"
        motionNotes={motionNotes}
        labels={labels}
      />,
    )
    const concept = screen.getByText('一句設計理念')
    expect(concept.className).toContain('line-clamp-2')
    expect(screen.queryByText('動態解說')).not.toBeInTheDocument()
  })

  it('reveals the full concept and motion notes after pressing expand', () => {
    render(
      <ProjectCardDetails
        designConcept="一句設計理念"
        motionNotes={motionNotes}
        labels={labels}
      />,
    )
    const button = screen.getByRole('button', { name: '展開' })
    expect(button).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(button)

    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveTextContent('收起')
    expect(screen.getByText('一句設計理念').className).not.toContain('line-clamp-2')
    expect(screen.getByText('動態解說')).toBeInTheDocument()
    expect(screen.getByText('墨暈場景漂移')).toBeInTheDocument()
    expect(screen.getByText('區段依序繪製')).toBeInTheDocument()
  })

  it('collapses again on a second press', () => {
    render(
      <ProjectCardDetails
        designConcept="一句設計理念"
        motionNotes={motionNotes}
        labels={labels}
      />,
    )
    const button = screen.getByRole('button', { name: '展開' })
    fireEvent.click(button)
    fireEvent.click(screen.getByRole('button', { name: '收起' }))

    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('動態解說')).not.toBeInTheDocument()
  })

  it('renders no button when there is nothing to expand', () => {
    render(
      <ProjectCardDetails designConcept="" motionNotes={[]} labels={labels} />,
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
