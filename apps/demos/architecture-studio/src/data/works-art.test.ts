import { describe, expect, it } from 'vitest'
import { WORKS_ART_SLUGS, WORKS_ART_WIDTH, WORKS_ART_HEIGHT, renderWorksArtSVG } from '../../scripts/generate-works-art.mjs'

describe('pixel-art works generator', () => {
  it('defines exactly six distinct architectural styles', () => {
    expect(WORKS_ART_SLUGS).toHaveLength(6)
    expect(new Set(WORKS_ART_SLUGS).size).toBe(6)
  })

  it('outputs crisp-edged SVG of the declared pixel dimensions', () => {
    for (const slug of WORKS_ART_SLUGS) {
      const svg = renderWorksArtSVG(slug)
      expect(svg, slug).toContain(`viewBox="0 0 ${WORKS_ART_WIDTH * 4} ${WORKS_ART_HEIGHT * 4}"`)
      expect(svg, slug).toContain('shape-rendering="crispEdges"')
      expect(svg, slug).toContain('<rect')
      // no antialiasing-friendly floating point coordinates
      expect(svg, slug).not.toMatch(/\d+\.\d+/)
    }
  })

  it('produces different pixel compositions for each of the six styles', () => {
    const svgs = WORKS_ART_SLUGS.map((slug) => renderWorksArtSVG(slug))
    expect(new Set(svgs).size).toBe(6)
  })

  it('uses a small shared palette (<= 16 colours) per style', () => {
    for (const slug of WORKS_ART_SLUGS) {
      const fills = renderWorksArtSVG(slug).match(/fill="#[0-9A-Fa-f]{6}"/g) ?? []
      expect(new Set(fills).size, slug).toBeLessThanOrEqual(16)
    }
  })
})
