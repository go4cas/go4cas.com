// Regenerate the home page's 1200x630 share image, assets/img/og-home.jpg: the fused face
// (The Machine left, The Man right, as on the landing page) with the wordmark below it.
//
// PRE-GENERATED and committed: the Cloudflare build does not run this. Re-run after
// changing the portraits (scripts/blend-portraits.mjs):
//
//   node scripts/make-og-home.mjs
//
// Needs `playwright` with Chromium where Node can find it, and network access for the fonts.
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const IMG = new URL('../assets/img/', import.meta.url).pathname
const portrait = async (file) => `data:image/avif;base64,${(await readFile(IMG + file)).toString('base64')}`
const [machine, man] = await Promise.all([portrait('me-professional.avif'), portrait('me-personal.avif')])

const html = `<!doctype html>
<link href="https://fonts.googleapis.com/css2?family=Audiowide&family=Space+Mono&display=block" rel="stylesheet">
<style>
  * { margin: 0; box-sizing: border-box; }
  body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #050506; }
  /* Both halves are mirrored and meet at x = 600, overlapping a pixel. */
  img { position: absolute; top: -352px; width: 340px; transform: scaleX(-1); filter: contrast(1.05) saturate(1.05); }
  .machine { left: 260px; }
  .man { left: 599px; }
  .shade { position: absolute; inset: 0; background:
    linear-gradient(90deg, #050506 266px, transparent 390px, transparent 810px, #050506 932px),
    linear-gradient(0deg, rgba(5, 5, 6, 0.96) 0, rgba(5, 5, 6, 0.8) 130px, transparent 230px); }
  .type { position: absolute; left: 0; right: 0; bottom: 36px; text-align: center; }
  h1 { font: 400 84px/1 Audiowide; color: #e8e8ec; }
  h1 i { font-style: normal; color: #7b7b84; }
  h1 b { font-weight: 400; color: #b63430; }
  p { margin-top: 16px; font: 400 23px/1 'Space Mono'; letter-spacing: 5px; color: #a4a4ad; }
</style>
<img class="machine" src="${machine}"><img class="man" src="${man}">
<div class="shade"></div>
<div class="type"><h1>go<i>4</i><b>cas</b></h1><p>One human · Two worlds</p></div>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(html, { waitUntil: 'networkidle' })
const loaded = await page.evaluate(() => document.fonts.ready.then(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family)))
if (!loaded.some((f) => /Audiowide/.test(f)) || !loaded.some((f) => /Space Mono/.test(f))) throw new Error('fonts did not load')
await page.screenshot({ path: `${IMG}og-home.jpg`, type: 'jpeg', quality: 88 })
await browser.close()
console.log('  wrote assets/img/og-home.jpg')
