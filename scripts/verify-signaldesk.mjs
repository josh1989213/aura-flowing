// One-off visual + interaction verification for SignalDesk UX fixes.
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync, mkdirSync } from 'node:fs'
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
}

mkdirSync('tmp-verify', { recursive: true })
const server = createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0]
  const rel = urlPath === '/' ? 'index.html' : normalize(urlPath).replace(/^([/\\])+/, '')
  const file = join(ROOT, rel)
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404); res.end('not found'); return
  }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' })
  createReadStream(file).pipe(res)
})

async function main() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const port = server.address().port
  const browser = await chromium.launch({ headless: true })
  const log = []
  const check = (name, ok, detail = '') => {
    log.push(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`)
    if (!ok) process.exitCode = 1
  }

  // Desktop 1440 + 1024
  for (const width of [1440, 1024]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`http://127.0.0.1:${port}/?preview=1`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.wire-layer path.wire-dash', { state: 'attached' })
    await page.screenshot({ path: `tmp-verify/signaldesk-${width}.png` })

    const wires = await page.locator('.wire-layer path.wire-dash').count()
    const pins = await page.locator('.wire-layer rect.port-pin').count()
    check(`${width} wires+pins`, wires === 8 && pins === 16, `wires=${wires} pins=${pins}`)
    check(`${width} command-only, no mode switch`, (await page.locator('.mode-switch').count()) === 0 && await page.locator('.command-overview').isVisible())
    check(`${width} three command stats`, (await page.locator('.command-stat').count()) === 3)

    // Categorized toolbar
    const desktopPanel = width >= 1024
    check(`${width} toolbar categories`, (await page.locator('.toolbar-category').count()) === 4)
    check(`${width} lucide icons in toolbar`, (await page.locator('.node-toolbar .toolbar-icon').count()) > 0)
    if (desktopPanel) {
      check(`${width} desktop toolbar visible`, await page.locator('.side-node-toolbar').isVisible())
      check(`${width} tablet tools button hidden`, !(await page.locator('.tablet-tools-button').isVisible()))
    } else {
      check(`${width} tablet tools button opens overlay`, (await page.locator('.tablet-tools-button').isVisible()))
      await page.locator('.tablet-tools-button').click()
      check(`${width} tablet overlay toolbar visible`, await page.locator('.toolbar-drawer.tablet .node-toolbar').isVisible())
      const tabletReal = page.locator('.toolbar-drawer.tablet .toolbar-item.real')
      check(`${width} tablet 8 real items or expanded groups`, (await tabletReal.count()) >= 3)
      await page.locator('.toolbar-drawer.tablet .toolbar-category-head').nth(1).click()
      check(`${width} tablet category expands`, (await tabletReal.count()) >= 5)
      await page.locator('.toolbar-close').click()
      check(`${width} tablet overlay closes`, (await page.locator('.toolbar-drawer.tablet').count()) === 0)
    }

    const back = await page.locator('.back-link').getAttribute('href')
    check(`${width} back link`, back === 'https://aura-flowing.com', String(back))

    check(`${width} approval gate not expanded before decision`, (await page.locator('.approval-panel.expanded').count()) === 0 && (await page.locator('#approval-approve').count()) === 0)
    check(`${width} inspector title contextual`, (await page.locator('.inspector-title').textContent()).includes('Inspector · '))
    check(`${width} no draft card before Run`, (await page.locator('[data-testid="draft-card"]').count()) === 0)

    // Blueprint stamp
    const stamp = page.locator('.blueprint-stamp')
    check(`${width} compact stamp visible`, await stamp.isVisible())
    check(`${width} old title-block removed`, (await page.locator('.title-block').count()) === 0)
    const stampBox = await stamp.boundingBox()
    check(`${width} stamp compact`, stampBox.width < 240 && stampBox.height < 40, `${Math.round(stampBox.width)}x${Math.round(stampBox.height)}`)

    // Zoom slider pill: slider changes zoom, % / Fit resets
    const beforeZoom = await page.locator('.zoom-level').textContent()
    await page.locator('.zoom-range').fill('80')
    const afterZoom = await page.locator('.zoom-level').textContent()
    check(`${width} zoom slider changes zoom`, beforeZoom !== afterZoom, `${beforeZoom} -> ${afterZoom}`)
    await page.locator('.zoom-level').click()
    const fitZoom = await page.locator('.zoom-level').textContent()
    check(`${width} fit button`, fitZoom === beforeZoom, `${fitZoom}`)

    // Drag zoom pill by handle
    const handle = page.locator('.zoom-drag-handle')
    const hb = await handle.boundingBox()
    const pillBefore = await page.locator('.zoom-pill').boundingBox()
    await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2)
    await page.mouse.down()
    await page.mouse.move(width - 60, 120, { steps: 10 })
    await page.mouse.up()
    const pillAfter = await page.locator('.zoom-pill').boundingBox()
    check(`${width} zoom pill drags`, Math.abs(pillAfter.x - pillBefore.x) > 50, `x=${Math.round(pillBefore.x)} -> ${Math.round(pillAfter.x)}`)
    check(`${width} zoom pill inside canvas`, pillAfter.x + pillAfter.width <= width && pillAfter.y >= 52, `x=${Math.round(pillAfter.x)} y=${Math.round(pillAfter.y)}`)

    // Wheel zoom
    const posBefore = await page.locator('.node-card').first().boundingBox()
    await page.mouse.move(width / 2, 450)
    await page.mouse.wheel(0, -120)
    await page.waitForTimeout(100)
    const posAfter = await page.locator('.node-card').first().boundingBox()
    check(`${width} wheel zoom moves nodes`, Math.abs(posAfter.x - posBefore.x) > 1 || Math.abs(posAfter.y - posBefore.y) > 1)

    // Drag node to far left of visible canvas
    const card = page.locator('.node-card').first()
    await page.locator('.zoom-level').click()
    const box = await card.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(30, 400, { steps: 12 })
    await page.mouse.up()
    const moved = await card.boundingBox()
    check(`${width} drag to left edge`, moved.x < 40, `x=${Math.round(moved.x)}`)

    await ctx.close()
  }

  // Desktop 1440: toolbar interactions, ghost snapback, Reports
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.side-node-toolbar .toolbar-category')

    // Expand all categories and verify 8 real + 6 demo items
    for (const i of [1, 2, 3]) await page.locator('.side-node-toolbar .toolbar-category-head').nth(i).click()
    const realCount = await page.locator('.side-node-toolbar .toolbar-item.real').count()
    const demoCount = await page.locator('.side-node-toolbar .toolbar-item.demo').count()
    check('toolbar has 8 real + 6 demo items', realCount === 8 && demoCount === 6, `real=${realCount} demo=${demoCount}`)
    check('demo items not focusable', await page.locator('.side-node-toolbar .toolbar-item.demo').first().getAttribute('tabindex') === '-1')

    // Hover blueprint feedback
    const scoreItem = page.locator('.side-node-toolbar .toolbar-item.real[data-node-id="score"]')
    await scoreItem.hover()
    await page.waitForTimeout(200)
    const hoverTransform = await scoreItem.evaluate((el) => getComputedStyle(el).transform)
    check('toolbar hover shifts 2px', hoverTransform.includes('2, 0') || hoverTransform.includes('2,0'), hoverTransform)

    // Real node locate syncs inspector
    await scoreItem.click()
    await page.waitForTimeout(600)
    check('toolbar real item locates node', (await page.locator('.inspector-title').textContent()).includes('Signal Scoring · N-04'))

    // Demo ghost drag + snapback hint, canvas node count stays 8
    const demoMail = page.locator('.side-node-toolbar .toolbar-item.demo[data-toolbar-item="demo-mail"]')
    const mb = await demoMail.boundingBox()
    await page.mouse.move(mb.x + mb.width / 2, mb.y + mb.height / 2)
    await page.mouse.down()
    await page.mouse.move(mb.x + 140, mb.y + 40, { steps: 8 })
    check('demo drag shows ghost', await page.locator('.toolbar-ghost').isVisible())
    await page.mouse.up()
    await page.waitForTimeout(300)
    check('demo drag shows hint', await page.locator('.toolbar-hint').isVisible())
    check('demo drag does not add nodes', (await page.locator('.node-card').count()) === 8)

    // Reports view
    await page.locator('.view-switch button[data-view="reports"]').click()
    check('reports view visible', await page.locator('[data-testid="reports-shell"]').isVisible())
    const rawVal = await page.locator('[data-funnel-stage="raw"] .report-funnel-value').textContent()
    const uniqueVal = await page.locator('[data-funnel-stage="unique"] .report-funnel-value').textContent()
    check('reports funnel 312 → 116', rawVal === '312' && uniqueVal === '116', `${rawVal}→${uniqueVal}`)
    const bins = await page.locator('[data-histogram-bin]').count()
    check('reports histogram has 10 bins', bins === 10)
    const reasonSum = await page.locator('[data-suppression-reason] .report-reason-count').evaluateAll(
      (els) => els.reduce((s, e) => s + Number(e.textContent), 0)
    )
    const blockedCount = Number((await page.locator('.reports-meta').textContent()).match(/(\d+) blocked/)?.[1] ?? -1)
    check('reports suppression sum matches blocked', reasonSum === blockedCount, `${reasonSum} vs ${blockedCount}`)

    // Reports block click returns to Command and locates node
    await page.locator('[data-report-section="histogram"]').click()
    check('reports block returns to Command', await page.locator('.canvas-viewport').isVisible())
    check('reports block locates node', (await page.locator('.inspector-title').textContent()).includes('Signal Scoring · N-04'))
    await page.screenshot({ path: 'tmp-verify/signaldesk-reports-1440.png' })

    // Real run reveals scoring knobs, then threshold change updates Reports live
    await page.locator('.run-button').click()
    await page.waitForSelector('#approval-approve', { timeout: 10000 })
    await page.locator('.view-switch button[data-view="reports"]').click()
    const keptBefore = await page.locator('[data-funnel-stage="kept"] .report-funnel-value').textContent()
    await page.locator('.view-switch button[data-view="command"]').click()
    for (let i = 1; i <= 3; i++) {
      const head = page.locator('.side-node-toolbar .toolbar-category-head').nth(i)
      if (await head.getAttribute('aria-expanded') === 'false') await head.click()
    }
    await page.locator('.side-node-toolbar .toolbar-item.real[data-node-id="score"]').click()
    await page.waitForSelector('#knob-threshold')
    await page.locator('#knob-threshold').fill('95')
    await page.locator('.view-switch button[data-view="reports"]').click()
    const marker = await page.locator('[data-testid="threshold-marker"]').getAttribute('x1')
    const keptAfter = await page.locator('[data-funnel-stage="kept"] .report-funnel-value').textContent()
    check('reports threshold marker moves & kept changes', marker !== '224' && keptBefore !== keptAfter, `x1=${marker} kept ${keptBefore}→${keptAfter}`)
    await page.screenshot({ path: 'tmp-verify/signaldesk-reports-1440.png' })
    await ctx.close()
  }

  // Run -> gate -> approval
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`http://127.0.0.1:${port}/?preview=1`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.approval-chip', { state: 'attached', timeout: 10000 })
    check('approval chip appears at gate', await page.locator('.approval-chip').isVisible())
    check('gate expanded with AWAITING DECISION', (await page.locator('.approval-panel.expanded h3').textContent()).includes('AWAITING DECISION'))
    await page.locator('.approval-chip').click()
    await page.waitForTimeout(600)
    check('approval buttons enabled', await page.locator('.approval-panel button.primary').isEnabled())
    check('chip focuses Approve button', await page.locator('#approval-approve').evaluate((el) => document.activeElement === el))
    check('inspector contextual at N-07', (await page.locator('.inspector-title').textContent()).includes('Human Approval · N-07'))
    await page.screenshot({ path: 'tmp-verify/signaldesk-gate-1440.png' })
    check('approval chip keeps canvas visible', await page.locator('.canvas-viewport').isVisible())
    await page.locator('.approval-panel button.primary').click()
    await page.waitForSelector('[data-testid="decision-flip-card"]')
    const flipText = await page.locator('[data-testid="decision-flip-card"]').textContent()
    check('3D decision flip card shows SENT', flipText.includes('SENT') && flipText.includes('RUN-0042'), flipText.slice(0, 70))
    check('approval buttons removed after decision', (await page.locator('#approval-approve').count()) === 0)
    check('approval result row shown', await page.locator('[data-testid="approval-result"]').isVisible())
    check('inspector contextual at N-08', (await page.locator('.inspector-title').textContent()).includes('Send & CRM Sync · N-08'))
    check('approval chip removed after decision', (await page.locator('.approval-chip').count()) === 0)
    check('post-approve canvas visible', await page.locator('.canvas-viewport').isVisible())
    check('post-approve 8 nodes visible', (await page.locator('.node-card').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 0).length)) === 8)
    check('post-approve terminal visible', await page.locator('.terminal-drawer').isVisible())
    check('post-approve inspector visible', await page.locator('.inspector').isVisible())
    await page.screenshot({ path: 'tmp-verify/signaldesk-sent-1440.png' })
    await page.waitForSelector('[data-testid="decision-flip-card"]', { state: 'detached', timeout: 6000 })
    check('decision flip card retracts', (await page.locator('[data-testid="decision-flip-card"]').count()) === 0)
    await ctx.close()
  }

  // Mobile 375
  {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
    const page = await ctx.newPage()
    await page.goto(`http://127.0.0.1:${port}/?preview=1`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.wire-layer path.wire-dash', { state: 'attached' })
    await page.screenshot({ path: 'tmp-verify/signaldesk-375.png' })
    check('375 short back link visible', await page.locator('.back-link-short').isVisible())
    check('375 full back link hidden', !(await page.locator('.back-link-full').isVisible()))
    check('375 zoom pill hidden', !(await page.locator('.zoom-pill').isVisible()))
    check('375 small Fit button visible', await page.locator('.mobile-fit-button').isVisible())
    check('375 edge tool handle visible', await page.locator('.mobile-tool-handle').isVisible())
    await page.locator('.mobile-tool-handle').click()
    check('375 tool drawer opens', await page.locator('.toolbar-drawer.mobile .node-toolbar').isVisible())
    await page.locator('.toolbar-drawer.mobile .toolbar-item.real[data-node-id="score"]').click()
    check('375 tool drawer closes on real select', (await page.locator('.toolbar-drawer.mobile').count()) === 0)
    check('375 no horizontal scroll', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))

    // Pinch via CDP touch events
    const zoomBefore = await page.locator('.zoom-level').textContent()
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 120, y: 350, id: 1 }, { x: 240, y: 350, id: 2 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 70, y: 350, id: 1 }, { x: 290, y: 350, id: 2 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(100)
    const zoomAfter = await page.locator('.zoom-level').textContent()
    check('375 pinch changes zoom', zoomBefore !== zoomAfter, `${zoomBefore} → ${zoomAfter}`)

    // Reports on mobile
    await page.locator('.view-switch button[data-view="reports"]').click()
    check('375 reports visible', await page.locator('[data-testid="reports-shell"]').isVisible())
    check('375 reports no horizontal scroll', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    await page.screenshot({ path: 'tmp-verify/signaldesk-reports-375.png' })
    await page.locator('.view-switch button[data-view="command"]').click()

    await page.waitForSelector('.approval-chip', { state: 'attached', timeout: 10000 })
    await page.locator('.approval-chip').click()
    await page.waitForTimeout(600)
    check('375 chip switches to Inspect tab', await page.locator('.mobile-tabs button.active').textContent() === 'Inspect')
    check('375 approval gate visible', await page.locator('.approval-panel.expanded').isVisible())
    await ctx.close()
  }

  // Reduced motion
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await page.goto(`http://127.0.0.1:${port}/?preview=1`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.wire-layer.reduced')
    const anim = await page.locator('.wire-dash').first().evaluate((el) => getComputedStyle(el).animationName)
    check('reduced motion stops wire animation', anim === 'none', anim)
    await page.locator('.run-button').click()
    await page.waitForSelector('#approval-approve')
    const gateAnim = await page.locator('.approval-panel.expanded').evaluate((el) => getComputedStyle(el).animationName)
    check('reduced motion gate has no expand animation', gateAnim === 'none', gateAnim)
    const hoverItem = page.locator('.side-node-toolbar .toolbar-item.real').first()
    await hoverItem.hover()
    const hoverTransform = await hoverItem.evaluate((el) => getComputedStyle(el).transform)
    check('reduced motion toolbar hover has no shift', hoverTransform === 'none' || hoverTransform === 'matrix(1, 0, 0, 1, 0, 0)', hoverTransform)
    await page.locator('#approval-approve').evaluate((e) => e.click())
    await page.waitForSelector('[data-testid="decision-flip-card"]')
    const transform = await page.locator('.decision-flip-card').evaluate((el) => getComputedStyle(el).transform)
    check('reduced motion flip card has no 3D transform', transform === 'none' || transform === 'matrix(1, 0, 0, 1, 0, 0)', transform)
    await ctx.close()
  }

  console.log(log.join('\n'))
  await browser.close()
}

main().catch((e) => { console.error(e); process.exitCode = 1 }).finally(() => server.close())
