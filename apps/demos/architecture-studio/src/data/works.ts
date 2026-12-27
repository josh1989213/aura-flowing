import monolith from '../assets/works/monolith.webp'
import terraced from '../assets/works/terraced.webp'
import brutalTower from '../assets/works/brutal-tower.webp'
import timberPavilion from '../assets/works/timber-pavilion.webp'
import cantilever from '../assets/works/cantilever.webp'
import courtyard from '../assets/works/courtyard.webp'

export type WorkAsset = {
  slug: string
  image: string
}

export type WorkCopy = {
  location: string
  name: string
  concept: string
  imageAlt: string
}

export type WorkEntry = WorkAsset & WorkCopy

export const WORK_ASSETS: readonly WorkAsset[] = [
  { slug: 'monolith', image: monolith },
  { slug: 'terraced', image: terraced },
  { slug: 'brutal-tower', image: brutalTower },
  { slug: 'timber-pavilion', image: timberPavilion },
  { slug: 'cantilever', image: cantilever },
  { slug: 'courtyard', image: courtyard },
]

export const WORKS_IMAGE_WIDTH = 512
export const WORKS_IMAGE_HEIGHT = 384
