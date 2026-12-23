/**
 * Two-level tag tree helpers (content/tags.md drives the parent links).
 *
 * Tags are a flat Payload collection with an optional self-referencing
 * `parent`. The wall only shows top-level chips, and a chip filters by the
 * whole subtree (selecting GSAP also matches ScrollTrigger posts), so both
 * behaviours live here as pure functions.
 */

export type TagLike = {
  id: number
  slug: string
  title: string
  parent?: number | { id: number } | null
}

/** Relationship fields come back as an id or a populated doc depending on depth. */
export function tagId(value: number | { id: number } | null | undefined): number | null {
  if (value == null) return null
  return typeof value === 'object' ? value.id : value
}

/** Tags without a parent, in the order they were handed in. */
export function topLevelTags<T extends TagLike>(tags: T[]): T[] {
  return tags.filter((tag) => tagId(tag.parent) === null)
}

/** The tag itself plus every descendant, for filtering a chip by subtree. */
export function descendantIds(tags: TagLike[], rootId: number): Set<number> {
  const ids = new Set<number>([rootId])
  let grew = true
  // Tags are only two levels deep, but looping until stable keeps this
  // correct if a grandchild is ever authored.
  while (grew) {
    grew = false
    for (const tag of tags) {
      const parent = tagId(tag.parent)
      if (parent !== null && ids.has(parent) && !ids.has(tag.id)) {
        ids.add(tag.id)
        grew = true
      }
    }
  }
  return ids
}
