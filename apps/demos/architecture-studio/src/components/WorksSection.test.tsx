// @vitest-environment jsdom
import React from 'react'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { dictionaries } from '../i18n'
import WorksSection from './WorksSection'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  })
})

afterEach(cleanup)

describe('WorksSection', () => {
  it('renders all six works with location and project name descriptions', () => {
    render(React.createElement(WorksSection, {
      content: dictionaries['zh-TW'].worksContent,
      title: dictionaries['zh-TW'].works,
    }))
    expect(screen.getByRole('heading', { level: 2, name: '精選作品' })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /雅筑典範/ })).toHaveLength(1)
    expect(screen.getByText('美貓國 貓力市')).toBeTruthy()
    expect(screen.getByText('盟犬國 狗勾洲')).toBeTruthy()
    expect(screen.getByText('長耳聯邦 兔原市')).toBeTruthy()
    expect(screen.getByText('棕熊王國 蜜栗鎮')).toBeTruthy()
    expect(screen.getByText('飛羽群島 鷹崖島')).toBeTruthy()
    expect(screen.getByText('果凍共和國 碰碰港')).toBeTruthy()
  })

  it('expands a focused drawer with concept, navigates with arrows, and closes with Escape', () => {
    render(React.createElement(WorksSection, {
      content: dictionaries['zh-TW'].worksContent,
      title: dictionaries['zh-TW'].works,
    }))
    const first = screen.getByRole('button', { name: /雅筑典範/ })
    fireEvent.click(first)
    expect(first.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('清水混凝土懸挑主體，以深凹窗與模板接縫定義晨光下的重量。')).toBeTruthy()
    act(() => {
      fireEvent.keyDown(window, { key: 'ArrowRight' })
    })
    expect(screen.getByText('搖尾台階')).toBeTruthy()
    expect(screen.getByText('逐層退台的植栽露台環抱中央天空井，讓綠意沿結構拾級而上。')).toBeTruthy()
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    expect(first.getAttribute('aria-pressed')).toBe('false')
    expect(screen.queryByText('作品 1 / 6')).toBeNull()
  })
})
