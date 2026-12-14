import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const server = await preview({ preview: { host: '127.0.0.1', port: 4173 } })
let browser
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  // Exercise the keyboard and drag fallback for embedded contexts.
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('Unavailable'))
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#colors button')
  assert.equal(await page.inputValue('#difficulty'), 'Veteran')
  await page.selectOption('#difficulty', 'Ace')
  await page.click('[aria-label="Cobalt paint"]')
  await page.mouse.move(590, 280)
  await page.mouse.down()
  await page.mouse.move(830, 280)
  await page.mouse.up()
  await page.mouse.wheel(0, -740)
  await page.click('#controls')
  await page.click('#confirm')
  await page.click('#sound')
  await page.click('#customize')
  await page.click('[data-frame="atlas"]')
  assert.ok(await page.isDisabled('#unlock'))
  await page.click('[data-frame="bastion"]')
  await page.click('[data-tab="paint"]')
  await page.selectOption('#finish', 'Alloy')
  await page.uncheck('#decals')
  await page.click('[data-tab="graphics"]')
  await page.selectOption('#quality', 'Balanced')
  await page.check('#counter')
  await page.click('#done')
  await page.reload()
  await page.waitForSelector('#colors button')
  assert.equal(await page.inputValue('#difficulty'), 'Ace')
  await page.selectOption('#difficulty', 'Veteran')
  await page.click('#sound')
  assert.match(await page.locator('#badge').innerText(), /bastion/i)
  assert.equal(await page.locator('#finish').inputValue(), 'Alloy')
  assert.equal(await page.isChecked('#decals'), false)
  assert.equal(await page.locator('#quality').inputValue(), 'Balanced')
  await page.click('#customize')
  await page.click('[data-tab="graphics"]')
  await page.selectOption('#quality', 'High')
  await page.click('#done')
  await page.click('#deploy')
  await page.waitForFunction(() => document.querySelector('#hp').textContent === '144 / 144')
  await page.waitForFunction(() => document.querySelector('#salvo').textContent === 'Salvo ready')
  await page.keyboard.press('Shift')
  await page.waitForFunction(() => document.querySelector('#energy').value < 90)
  await page.keyboard.down('d')
  await page.keyboard.down('f')
  await page.keyboard.down('r')
  await page.waitForFunction(() => document.querySelector('#wave').textContent.includes('1 / 12'))
  for (const key of ['d', 'f', 'r']) await page.keyboard.up(key)
  await page.keyboard.press('p')
  await page.waitForSelector('dialog[open]')
  await page.click('#confirm')
  await page.click('#pause')
  await page.click('#leave')
  await page.waitForSelector('#hangar')
  assert.equal(await page.locator('[aria-label="Cobalt paint"]').getAttribute('aria-pressed'), 'true')
  await page.click('#customize')
  await page.click('[data-tab="frames"]')
  await page.click('[data-frame="swift"]')
  await page.click('[data-tab="graphics"]')
  await page.selectOption('#quality', 'Performance')
  await page.click('#done')
  await page.click('#deploy')
  await page.waitForFunction(() => document.querySelector('#hp').textContent === '76 / 76')
  await page.waitForFunction(() => document.querySelector('#wave').textContent.includes('0 / 12'))
  await page.keyboard.press('p')
  await page.click('#leave')
  await page.click('#duel')
  await page.waitForSelector('#boss')
  assert.equal(await page.locator('#lock').textContent(), 'Tracking')
  await page.keyboard.down('q')
  await page.waitForFunction(() => document.querySelector('#charge').textContent === 'Charge 100%')
  await page.keyboard.up('q')
  await page.waitForFunction(() => document.querySelector('#rivalHP').textContent !== '100%')
  await page.keyboard.press('e')
  await page.waitForFunction(() => document.querySelector('#blade').textContent.includes('s'))
  await page.keyboard.down('Space')
  await page.waitForFunction(() => document.querySelector('#energy').value < 72)
  await page.keyboard.up('Space')
  await page.keyboard.press('c')
  await page.waitForFunction(() => document.querySelector('#velocity').textContent.includes('0.0 m ALT'))
  await page.keyboard.press('p')
  await page.click('#leave')
  await page.waitForSelector('#hangar')
  for (const [name, identity] of [
    ['Neon Siege', 'WARDEN'],
    ['Sky Break', 'SERAPH'],
  ]) {
    await page.getByRole('button', { name }).click()
    await page.click('#deploy')
    await page.waitForFunction(
      (label) => document.querySelector('#hud').innerText.includes(label),
      identity,
    )
    if (identity === 'SERAPH') {
      await page.waitForSelector('#boss')
      await page.waitForFunction(
        () => document.querySelector('#intent').textContent === 'Skyfall',
        {},
        { timeout: 60000 },
      )
    }
    await page.keyboard.press('p')
    await page.click('#leave')
    await page.waitForSelector('#hangar')
  }
  // Seed just the wallet in this isolated browser profile.
  await page.evaluate(() => {
    const opts = JSON.parse(localStorage.getItem('ironfall.workshop'))
    localStorage.setItem('ironfall.workshop', JSON.stringify({ ...opts, credits: 1000 }))
  })
  await page.reload()
  await page.click('#customize')
  await page.click('[data-frame="strix"]')
  await page.click('#unlock')
  await page.click('[data-tab="store"]')
  await page.click('#shell')
  assert.equal(await page.textContent('#wallet'), '170 CR')
  await page.click('[data-tab="assembly"]')
  await page.selectOption('#arms', 'bastion')
  assert.equal(await page.inputValue('#module'), 'shell')
  await page.click('[data-tab="graphics"]')
  await page.selectOption('#shake', 'Reduced')
  await page.click('#done')
  await page.reload()
  await page.waitForSelector('#colors button')
  assert.equal(await page.inputValue('#shake'), 'Reduced')
  assert.equal(await page.inputValue('#arms'), 'bastion')
  assert.equal(await page.textContent('#wallet'), '170 CR')
  await page.click('#duel')
  await page.waitForFunction(() => document.querySelector('#hp').textContent === '108 / 108')
  await page.keyboard.down('w')
  await page.waitForFunction(
    () => parseInt(document.querySelector('.marker.locked span')?.textContent.match(/[0-9]+/)?.[0]) < 22,
  )
  await page.keyboard.press('e')
  await page.keyboard.up('w')
  await page.waitForFunction(() => !document.querySelector('#cut').hidden)
  assert.match(await page.textContent('#cut'), /Blade hit/)
  assert.deepEqual(errors, [])
  console.log('Chrome smoke test passed')
} finally {
  await browser?.close()
  server.httpServer.close()
}
