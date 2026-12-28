import type { Locale } from '@/i18n/routing'

/**
 * Maps an article (collection + slug) to the inspiration note that explains
 * how the effect is made, or to the inspiration library root.
 *
 * Source-code paths (`sourcePath`) are internal provenance only and are never
 * exposed in public UI or article copy (see
 * runs/decisions/2026-12-29-hide-source-path.md).
 */
const EN_INSPIRATION_BY_ARTICLE: Record<string, string> = {
  'posts:principle-card-stack': '/inspiration/card-stack-3d',
  'posts:ink-ring-to-seal': '/inspiration/ring-to-ink',
  'posts:ink-scene-threejs': '/inspiration/ring-to-ink',
  'inspirations:section-weighted-daylight': '/inspiration/section-weighted-daylight',
  'inspirations:tower-yaw-shadow-sweep': '/inspiration/tower-yaw-shadow-sweep',
  'inspirations:dusk-visibility': '/inspiration/dusk-visibility',
}

const ZH_INSPIRATION_BY_ARTICLE: Record<string, string> = {
  'posts:服務理念卡牌': '/inspiration/卡片堆疊3D',
  'posts:同心圓到朱印': '/inspiration/同心圓到墨',
  'posts:墨暈場景': '/inspiration/同心圓到墨',
  'inspirations:等權重日照': '/inspiration/等權重日照',
  'inspirations:塔體微轉影子掃動': '/inspiration/塔體微轉影子掃動',
  'inspirations:暮色可見性': '/inspiration/暮色可見性',
}

export function inspirationOriginHref(
  collection: 'posts' | 'inspirations',
  slug: string | null | undefined,
  locale: Locale | string,
): string {
  if (!slug) return '/inspiration'
  const table = locale === 'zh-TW' ? ZH_INSPIRATION_BY_ARTICLE : EN_INSPIRATION_BY_ARTICLE
  return table[`${collection}:${slug}`] ?? '/inspiration'
}
