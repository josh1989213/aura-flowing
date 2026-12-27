import { getTranslations } from 'next-intl/server'

import { MakerSignature, type MakerSignatureCopy } from './MakerSignature'

/**
 * Server wrapper for the five strokes + signature section (home.md 02).
 * Copy stays in the locale message files; only the interactions are client-side.
 */
const STROKES = ['year', 'aquarius', 'cs', 'experience', 'tools'] as const

export async function MakerSection() {
  const t = await getTranslations('home')

  const copy: MakerSignatureCopy = {
    makerLabel: t('makerLabel'),
    makerTitle: t('makerTitle'),
    makerLead: t('makerLead'),
    makerAiLead: t('makerAiLead'),
    makerCaption: t('makerCaption'),
    makerPlay: t('makerPlay'),
    makerReplay: t('makerReplay'),
    makerReduced: t('makerReduced'),
    makerPortraitAlt: t('makerPortraitAlt'),
    makerStrokes: Object.fromEntries(
      STROKES.map((key) => [
        key,
        { title: t(`makerStrokes.${key}.title`), body: t(`makerStrokes.${key}.body`) },
      ]),
    ),
  }

  return <MakerSignature t={copy} />
}
