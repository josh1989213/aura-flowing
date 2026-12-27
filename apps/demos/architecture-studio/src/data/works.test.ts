import { describe, expect, it } from 'vitest'
import { WORK_ASSETS, WORKS_IMAGE_HEIGHT, WORKS_IMAGE_WIDTH } from './works'

describe('works catalogue', () => {
  it('pairs all six slugs with distinct bundled images and declared dimensions', () => {
    expect(WORK_ASSETS).toHaveLength(6)
    expect(new Set(WORK_ASSETS.map((w) => w.slug)).size).toBe(6)
    expect(new Set(WORK_ASSETS.map((w) => w.image)).size).toBe(6)
    expect(WORKS_IMAGE_WIDTH).toBe(512)
    expect(WORKS_IMAGE_HEIGHT).toBe(384)
  })
})
