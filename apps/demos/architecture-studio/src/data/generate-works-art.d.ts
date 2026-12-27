declare module '*/generate-works-art.mjs' {
  export const WORKS_ART_WIDTH: number
  export const WORKS_ART_HEIGHT: number
  export const PIXEL_SCALE: number
  export const WORKS_ART_SLUGS: string[]
  export function renderWorksArtSVG(slug: string): string
  export function generateWorksArt(): Promise<Array<{ slug: string; file: string; width: number; height: number; bytes: number }>>
}
