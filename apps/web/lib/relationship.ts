/**
 * Relationship helpers shared by server and client components.
 *
 * Kept out of `lib/payload.ts` on purpose: that module imports the Payload
 * config, so a client component importing it pulls the whole CMS (and its
 * node: built-ins) into the browser bundle and breaks the build.
 */

/** Resolve a relationship field that may be a bare id or a populated doc. */
export function populated<T extends { id: number }>(value: T | number | null | undefined): T | null {
  return typeof value === 'object' && value !== null ? value : null
}
