import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const server = await preview({ preview: { host: '127.0.0.1', port: 4175 } })
let browser
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const client = await page.context().newCDPSession(page)
  const touches = (type, ...touchPoints) =>
    client.send('Input.dispatchTouchEvent', { type, touchPoints })
  const point = async (selector, id = 0) => {
    const { x, y, width, height } = await page.locator(selector).boundingBox()
    return { x: Math.round(x + width / 2), y: Math.round(y + height / 2), id }
  }
  const action = (name) => '[data-action="' + name + '"]'
  const wait = (fn) => page.waitForFunction(fn)
  async function viewport(width, height) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(
      ([w, h]) => innerWidth === w && innerHeight === h && visualViewport.scale === 1,
      [width, height],
    )
    const clipped = await page.evaluate(() => {
      const visible = [
        ...document.querySelectorAll(
          '#stick,#actions button,#pause,#deploy,#bayActions button,#contracts button,#sound,#controls,#meters,#boss,#readout',
        ),
      ]
      return visible
        .filter((el) => {
          const r = el.getBoundingClientRect()
          if (!r.width) return false
          return r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight
        })
        .map((el) => el.id || el.dataset.action || el.title)
    })
    assert.deepEqual(clipped, [])
  }
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#colors button')
  assert.equal(await page.inputValue('#quality'), 'Performance')
  await viewport(390, 844)
  await page.tap('#controls')
  await page.waitForSelector('#touchHelp')
  await page.tap('#confirm')
  await page.tap('#customize')
  await page.tap('[data-tab=assembly]')
  await page.selectOption('#arms', 'swift')
  await page.tap('#done')
  await viewport(568, 320)
  await viewport(844, 390)
  await page.selectOption('#difficulty', 'Standard')
  await page.tap('#deploy')
  await page.waitForSelector('#pad')
  await wait(() => document.querySelector('#lock').textContent === 'Tracking')
  const stick = await point('#stick')
  const fire = await point(action('fire'), 1)
  const right = { ...stick, x: stick.x + 44 }
  await touches('touchStart', stick)
  await touches('touchMove', right)
  await touches('touchStart', right, fire)
  await wait(() => document.querySelector('#wave').textContent.includes('1 / 12'))
  assert.match(await page.textContent('#velocity'), /^[1-9]/)
  assert.ok(await page.isVisible('[data-action=fire].down'))
  await touches('touchEnd')
  await wait(() => !document.querySelector('#actions .down'))
  await wait(() => document.querySelector('#lock').textContent === 'Tracking')
  await page.tap(action('dash'))
  await wait(() => document.querySelector('#energy').value < 90)
  await page.tap(action('salvo'))
  await wait(() => document.querySelector('#salvo').textContent.endsWith('s'))
  await touches('touchStart', await point(action('lift')))
  await wait(() => parseFloat(document.querySelector('#velocity').textContent.split('·')[1]) > 3)
  await touches('touchEnd')
  await page.tap(action('dive'))
  await wait(() => document.querySelector('#velocity').textContent.includes('0.0 m ALT'))
  await page.tap('#pause')
  await page.tap('#leave')
  await page.tap('#duel')
  await page.waitForSelector('#boss')
  await viewport(390, 844)
  await touches('touchStart', { id: 0, x: 200, y: 250 })
  await touches('touchMove', { id: 0, x: 270, y: 250 })
  await touches('touchEnd')
  await wait(() => document.querySelector('#lock').textContent !== 'Tracking')
  await page.tap(action('cycle'))
  await wait(() => document.querySelector('#lock').textContent === 'Tracking')
  await touches('touchStart', await point(action('charge')))
  await wait(() => document.querySelector('#charge').textContent === 'Charge 100%')
  await touches('touchEnd')
  await wait(() => document.querySelector('#rivalHP').textContent !== '100%')
  await page.tap(action('blade'))
  await wait(() => document.querySelector('#blade').textContent.endsWith('s'))
  const lift = await point(action('lift'))
  await touches('touchStart', lift)
  await touches('touchStart', lift, await point('#pause', 1))
  await touches('touchEnd')
  await page.waitForSelector('dialog[open]', { timeout: 4000 })
  assert.equal(await page.locator('#actions .down').count(), 0)
  await page.tap('#confirm')
  await viewport(568, 320)
  await page.tap('#pause')
  await page.tap('#leave')
  await page.waitForSelector('#hangar')
  assert.deepEqual(errors, [])
  console.log('Chrome mobile touch and rotation checks passed')
} finally {
  await browser?.close()
  server.httpServer.close()
}
