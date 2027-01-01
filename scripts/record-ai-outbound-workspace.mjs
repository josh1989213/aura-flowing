// One-off recording helper for the 3s /works card video.
// Serves the built demo from apps/web/public/demos/ on an ephemeral port
// (so it never touches the declared dev ports 5174/8789/5175).
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { createReadStream, copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require('C:/Users/user/Desktop/SAOME-REBUILD/node_modules/playwright-core')

const ROOT = 'apps/web/public/demos/ai-outbound-workspace'
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
}

mkdirSync('tmp-record', { recursive: true })

const server = createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0]
  const rel = urlPath === '/' ? 'index.html' : normalize(urlPath).replace(/^([/\\])+/, '')
  const file = join(ROOT, rel)
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404)
    res.end('not found')
    return
  }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' })
  createReadStream(file).pipe(res)
})

async function main() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const port = server.address().port
  const browser = await chromium.launch({ headless: true })
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    recordVideo: { dir: 'tmp-record', size: { width: 1440, height: 900 } },
  })
  const page = await ctx.newPage()
  await page.goto(`http://127.0.0.1:${port}/?preview=1`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(600)
  await page.locator('button.run-button').click()
  await page.waitForTimeout(2200)
  await page.locator('.approval-chip').click()
  await page.locator('.approval-panel button.primary').click()
  await page.waitForTimeout(500)
  const video = page.video()
  await ctx.close()
  const webm = await video.path()
  copyFileSync(webm, 'tmp-record/ai-outbound-workspace.webm')
  console.log('RECORDED:', webm)
  await browser.close()
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1 })
  .finally(() => server.close())
