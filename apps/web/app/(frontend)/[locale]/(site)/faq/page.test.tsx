import { describe, expect, it, vi } from 'vitest'

import en from '@/messages/en.json'
import zh from '@/messages/zh-TW.json'

// next-intl's navigation helper imports next/navigation through an ESM
// subpath that Vitest cannot resolve; a Link that renders a plain anchor is
// all these tests need (same pattern as Nav.test.tsx).
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
}))

import { faqAnswerNode, faqPairs, faqPlainText } from './page'

const LINK_TAG = /<([a-zA-Z0-9]+)>([^<]*)<\/\1>/g

type FaqMessages = Parameters<typeof faqPairs>[0]

const locales: { name: string; faq: FaqMessages }[] = [
  { name: 'en', faq: en.faq as unknown as FaqMessages },
  { name: 'zh-TW', faq: zh.faq as unknown as FaqMessages },
]

function allAnswers(messages: FaqMessages) {
  return [
    messages.tldr,
    ...messages.order.flatMap((group) => messages.groups[group].items.map((item) => item.a)),
  ]
}

describe('FAQ messages', () => {
  it('has 29 Q&As in the same six groups in both locales', () => {
    for (const { faq } of locales) {
      expect(faq.order).toEqual(['A', 'B', 'C', 'D', 'E', 'F'])
      expect(faqPairs(faq)).toHaveLength(29)
      for (const group of faq.order) {
        expect(faq.groups[group].items.length).toBeGreaterThan(0)
        for (const item of faq.groups[group].items) {
          expect(item.q.trim()).toBeTruthy()
          expect(item.a.trim()).toBeTruthy()
        }
      }
    }
  })

  it('resolves every inline link token to a real link entry', () => {
    for (const { faq } of locales) {
      for (const text of allAnswers(faq)) {
        for (const match of text.matchAll(LINK_TAG)) {
          expect(faq.links[match[1]]).toBeDefined()
        }
        expect(faqPlainText(text)).not.toMatch(LINK_TAG)
      }
    }
  })

  it('keeps FAQPage JSON-LD answers identical to the visible text', () => {
    for (const { faq } of locales) {
      const pairs = faqPairs(faq)
      for (const group of faq.order) {
        faq.groups[group].items.forEach((item) => {
          const pair = pairs.find((candidate) => candidate.question === item.q)
          expect(pair?.answer).toBe(faqPlainText(item.a))
        })
      }
    }
  })

  it('renders inline links as locale-aware anchors', () => {
    const node = faqAnswerNode('See <aLink>Works</aLink> now.', {
      aLink: { label: 'Works', href: '/works' },
    })
    expect(node).toHaveLength(3)
  })
})
