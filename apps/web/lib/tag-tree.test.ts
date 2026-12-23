import { describe, expect, it } from 'vitest'

import { descendantIds, tagId, topLevelTags } from './tag-tree'

const tags = [
  { id: 1, slug: 'gsap', title: 'GSAP' },
  { id: 2, slug: 'scrolltrigger', title: 'ScrollTrigger', parent: 1 },
  { id: 3, slug: 'motion', title: 'Motion', parent: { id: 1 } },
  { id: 4, slug: 'three.js', title: 'three.js' },
  { id: 5, slug: 'shaders', title: 'Shaders', parent: 4 },
]

describe('tagId', () => {
  it('reads both a bare id and a populated relationship', () => {
    expect(tagId(3)).toBe(3)
    expect(tagId({ id: 7 })).toBe(7)
    expect(tagId(null)).toBeNull()
    expect(tagId(undefined)).toBeNull()
  })
})

describe('topLevelTags', () => {
  it('keeps only tags without a parent', () => {
    expect(topLevelTags(tags).map((tag) => tag.slug)).toEqual(['gsap', 'three.js'])
  })
})

describe('descendantIds', () => {
  it('includes the tag itself and its children', () => {
    expect([...descendantIds(tags, 1)].sort()).toEqual([1, 2, 3])
    expect([...descendantIds(tags, 4)].sort()).toEqual([4, 5])
  })

  it('is just the tag when it has no children', () => {
    expect([...descendantIds(tags, 5)]).toEqual([5])
  })
})
