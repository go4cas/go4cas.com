// Regenerate the Road to Live stills from the built site's own 3D scene:
//   assets/img/road-{1100,1600,2200}.{avif,webp}   landscape poster (and hub teaser)
//   assets/img/road-portrait-780.{avif,webp}       phone poster
//   assets/img/og-road.jpg                         1200x630 share card
//
// PRE-GENERATED and committed, like the og cards: the Cloudflare build does not
// run this. Re-run after a project changes stage, or a project or logo is added:
//
//   bun run build && npx serve dist -l 8765   (any static server on :8765)
//   node scripts/make-road-poster.mjs
//
// Needs `playwright` (with Chromium) and `sharp` installed where Node can find them.
import { chromium } from 'playwright'
import sharp from 'sharp'

const BASE = process.env.ROAD_URL ?? 'http://localhost:8765/work/road/?poster'
const OUT = new URL('../assets/img/', import.meta.url).pathname

async function shoot(browser, viewport, scale) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale })
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.waitForSelector('.road-stage.is-3d', { timeout: 60000 })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(1500)
  const png = await (await page.$('#road-stage')).screenshot()
  await page.close()
  return png
}

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
// Landscape: the stage is 1100x600 on a wide screen.
const wide = await sharp(await shoot(browser, { width: 1440, height: 900 }, 2)).resize(2200, 1200, { fit: 'cover' }).toBuffer()
for (const w of [1100, 1600, 2200]) {
  const img = sharp(wide).resize(w)
  await img.clone().avif({ quality: 50, effort: 6 }).toFile(`${OUT}road-${w}.avif`)
  await img.clone().webp({ quality: 78 }).toFile(`${OUT}road-${w}.webp`)
}
await sharp(wide).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 82, mozjpeg: true }).toFile(`${OUT}og-road.jpg`)
// Portrait: a phone's stage (about 342x590 at 390 wide).
const tall = await sharp(await shoot(browser, { width: 390, height: 844 }, 2.5)).resize(780, 1346, { fit: 'cover' }).toBuffer()
await sharp(tall).avif({ quality: 50, effort: 6 }).toFile(`${OUT}road-portrait-780.avif`)
await sharp(tall).webp({ quality: 78 }).toFile(`${OUT}road-portrait-780.webp`)
await browser.close()
console.log('✓ road stills written to assets/img/')
