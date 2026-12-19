// Walks through the app in Chromium at iPad and phone sizes and saves screenshots.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const URL = process.env.URL || 'http://localhost:4173/'
const OUT = process.env.OUT || '/tmp/shots'
fs.mkdirSync(OUT, { recursive: true })
const only = process.argv[2]

const STATE = (extra = {}) => JSON.stringify({ onboarded: true, input: 'touch', level: 'new', ...extra })

async function run(name, viewport, fn, opts = {}) {
  if (only && !name.startsWith(only)) return
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] })
  const ctx = await b.newContext({ viewport, deviceScaleFactor: 1, hasTouch: !!opts.touch })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  if (opts.state) await page.addInitScript((s) => localStorage.setItem('nada.v1', s), opts.state)
  await page.goto(URL)
  await page.waitForTimeout(600)
  const shot = async (n) => page.screenshot({ path: path.join(OUT, `${name}-${n}.png`) })
  try {
    await fn(page, shot)
  } catch (e) {
    errors.push('SCRIPT: ' + e.message)
    await shot('error')
  }
  if (errors.length) console.log(name, 'ERRORS:\n  ' + errors.join('\n  '))
  else console.log(name, 'ok')
  await b.close()
}

const tapKey = async (page, key, n = 1) => {
  for (let i = 0; i < n; i++) {
    await page.keyboard.down(key)
    await page.waitForTimeout(60)
    await page.keyboard.up(key)
    await page.waitForTimeout(120)
  }
}

;(async () => {
  const ipad = { width: 1180, height: 820 }
  const phoneL = { width: 844, height: 390 }
  const phoneP = { width: 390, height: 844 }

  await run('01-onboard', ipad, async (page, shot) => {
    await shot('welcome')
    await page.click('text=Get started')
    await shot('level')
    await page.click('text=Next')
    await shot('input')
  })

  for (const [name, vp] of [['02-home-ipad', ipad], ['03-home-phone', phoneP]]) {
    await run(name, vp, async (page, shot) => {
      await shot('course')
      await page.click('.tab:has-text("Songs")')
      await page.waitForTimeout(200)
      await shot('songs')
      await page.click('.tab:has-text("Me")')
      await shot('me')
    }, { state: STATE({ lessons: { 'l-middle-c': 3, 'l-cde': 2 }, xp: 120, streak: 3, lastDay: new Date().toISOString().slice(0, 10) }) })
  }

  await run('04-lesson-ipad', ipad, async (page, shot) => {
    await page.click('text=Start first lesson')
    await page.waitForTimeout(500)
    await shot('intro')
    await tapKey(page, 'a')
    await page.waitForTimeout(300)
    await shot('intro-done')
    await page.click('text=Continue')
    await page.waitForTimeout(800)
    await shot('learn')
    await tapKey(page, 's') // wrong note
    await page.waitForTimeout(100)
    await shot('learn-wrong')
    await tapKey(page, 'a', 4)
    await page.waitForTimeout(500)
    await shot('learn-mid')
    await tapKey(page, 'a', 8)
    await page.waitForTimeout(1500)
    await shot('learn-result')
    await page.click('text=Next')
    await page.waitForTimeout(1200)
    await shot('play-countin')
    await page.waitForTimeout(3200)
    await shot('play')
  }, { state: STATE() })

  await run('05-player-phone', phoneL, async (page, shot) => {
    await page.click('text=Continue')
    await page.waitForTimeout(600)
    await shot('learn')
    await tapKey(page, 'd', 1)
    await tapKey(page, 'a', 1)
    await page.waitForTimeout(500)
    await shot('learn2')
  }, { state: STATE({ lessons: { 'l-middle-c': 3, 'l-cde': 2, 'l-hot-cross': 2 }, labels: 'letters' }) })

  await run('06-song', ipad, async (page, shot) => {
    await page.click('.tab:has-text("Songs")')
    await page.click('text=Minuet in G')
    await page.waitForTimeout(300)
    await shot('detail')
    await page.click('text=Both hands')
    await page.click('text=Start')
    await page.waitForTimeout(900)
    await shot('learn-both')
  }, { state: STATE() })

  await run('07-falling', ipad, async (page, shot) => {
    await page.click('.tab:has-text("Songs")')
    await page.click('text=Ode to Joy')
    await page.click('.mode:has-text("Play")')
    await page.click('text=Start')
    await page.waitForTimeout(5200)
    await shot('play')
  }, { state: STATE({ notation: 'falling' }) })

  await run('08-sheet-play', ipad, async (page, shot) => {
    await page.click('.tab:has-text("Songs")')
    await page.click('text=Für Elise')
    await page.click('text=Both hands')
    await page.click('.mode:has-text("Play")')
    await page.click('text=Start')
    await page.waitForTimeout(6000)
    await shot('play')
  }, { state: STATE() })

  await run('09-settings', ipad, async (page, shot) => {
    await page.click('.tab:has-text("Me")')
    await page.click('text=Settings')
    await page.waitForTimeout(300)
    await shot('settings')
  }, { state: STATE() })
  await run('10-intro-scale', ipad, async (page, shot) => {
    await page.click('[aria-label="The C Scale"]')
    await page.waitForTimeout(700)
    await shot('intro')
  }, { state: STATE({ level: 'reads' }) })

  await run('11-onboard-phone', phoneP, async (page, shot) => {
    await shot('welcome')
  })
})()
