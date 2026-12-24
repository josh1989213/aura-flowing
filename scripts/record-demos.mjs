// Playwright 錄製腳本（需安裝 @playwright/test）
// 執行: npx playwright test scripts/record-demos.mjs

import { chromium } from 'playwright'
import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'

const DEMO_URL = 'http://localhost:5174'
const OUTPUT_DIR = 'apps/web/public/media/demo-cards'

async function recordDemo() {
  const browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: {
      dir: OUTPUT_DIR,
      size: { width: 1280, height: 720 },
    },
  })

  const page = await context.newPage()
  await page.goto(DEMO_URL)

  // 捲動展示
  await page.evaluate(() => {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
  })
  await page.waitForTimeout(3000)

  await context.close()
  await browser.close()

  // 轉檔（需安裝 ffmpeg）
  const files = fs.readdirSync(OUTPUT_DIR)
  const videoFile = files.find((f) => f.endsWith('.webm'))
  if (videoFile) {
    const inputPath = path.join(OUTPUT_DIR, videoFile)
    const outputPath = path.join(OUTPUT_DIR, 'architecture-studio-card.webm')
    execSync(`ffmpeg -i ${inputPath} -c:v libvpx-vp9 -crf 30 ${outputPath}`)
    console.log('Video recorded and converted:', outputPath)
  }
}

recordDemo().catch(console.error)