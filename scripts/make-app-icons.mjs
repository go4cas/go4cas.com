// Regenerate the home screen and browser tab icons from the two AVIF portraits:
//   assets/icons/apple-touch-icon.png   180   iOS home screen
//   assets/icons/app-{192,512}.png            manifest icons, purpose "any"
//   assets/icons/app-maskable-512.png         manifest icon, purpose "maskable"
//   assets/favicon/favicon-{16,32,48,192}.png  browser tab, tighter crop
//   assets/favicon/favicon.ico                 the same at 16, 32 and 48
//
// PRE-GENERATED and committed, like the og cards: the Cloudflare build does not
// run this. Re-run after changing the portraits:
//
//   node scripts/make-app-icons.mjs
//
// Needs `sharp` installed where Node can find it.
import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const IMG = new URL('../assets/img/', import.meta.url).pathname
const OUT = new URL('../assets/icons/', import.meta.url).pathname
const TAB = new URL('../assets/favicon/', import.meta.url).pathname

// Each portrait is half a face. Mirrored and joined at the cut edge they make the
// landing page's fused face: The Machine on the left, The Man on the right. The join is
// already blended in the portraits (scripts/blend-portraits.mjs).
const half = (file) => sharp(IMG + file).flop().removeAlpha().raw().toBuffer({ resolveWithObject: true })

// The lifts brighten the shadows, which otherwise go black at icon size. The Machine is
// darker and needs more, so the lift eases from one to the other across the middle of the
// face. A step at the join would bring back a visible line.
const EASE = 150

async function fuse(machineLift, manLift) {
  const [machine, man] = await Promise.all([half('me-professional.avif'), half('me-personal.avif')])
  const seam = machine.info.width
  const width = seam + man.info.width
  const height = machine.info.height
  const raw = { width, height, channels: 3 }
  const data = Buffer.alloc(width * height * 3)
  for (let x = 0; x < width; x++) {
    const [from, fx] = x < seam ? [machine, x] : [man, x - seam]
    const t = Math.min(1, Math.max(0, (x - seam + EASE) / (2 * EASE)))
    const lift = machineLift + (manLift - machineLift) * t * t * (3 - 2 * t)
    for (let y = 0; y < height; y++) {
      for (let c = 0; c < 3; c++) {
        const v = from.data[(y * from.info.width + fx) * 3 + c]
        data[(y * width + x) * 3 + c] = Math.round(255 * (v / 255) ** (1 / lift))
      }
    }
  }
  return { png: await sharp(data, { raw }).png().toBuffer(), seam }
}

const crop = ({ png, seam }, { size, top }) =>
  sharp(png).extract({ left: seam - size / 2, top, width: size, height: size })

// Square crops centred on the seam. Maskable is looser, so eyes, mouth and jaw stay
// inside the central 80% circle that Android launchers never cut.
const CLOSE = { size: 760, top: 300 }
const LOOSE = { size: 858, top: 195 }
// Tab icons are tiny: brow to mouth only, brighter, so the blue eye still reads at 16px.
const TIGHT = { size: 480, top: 440 }

const face = await fuse(1.35, 1.1)
const brightFace = await fuse(1.6, 1.25)

async function icon(name, px, area) {
  await crop(face, area)
    .resize(px, px, { kernel: 'lanczos3' })
    .png({ palette: true, colours: 256, dither: 0.8, compressionLevel: 9, effort: 10 })
    .toFile(OUT + name)
  console.log(`  wrote assets/icons/${name}`)
}

await mkdir(OUT, { recursive: true })
await icon('apple-touch-icon.png', 180, CLOSE)
await icon('app-192.png', 192, CLOSE)
await icon('app-512.png', 512, CLOSE)
await icon('app-maskable-512.png', 512, LOOSE)

const tabIcon = (px) =>
  crop(brightFace, TIGHT)
    .resize(px, px, { kernel: 'lanczos3' })
    .sharpen({ sigma: 0.6 })
    .png({ palette: px > 48, compressionLevel: 9, effort: 10 })
    .toBuffer()

// An .ico is a small directory followed by the images, which may be plain PNGs.
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(images.length, 4)
  let offset = head.length
  images.forEach(({ px, png }, i) => {
    const at = 6 + 16 * i
    head.writeUInt8(px, at)
    head.writeUInt8(px, at + 1)
    head.writeUInt16LE(1, at + 4)
    head.writeUInt16LE(24, at + 6)
    head.writeUInt32LE(png.length, at + 8)
    head.writeUInt32LE(offset, at + 12)
    offset += png.length
  })
  return Buffer.concat([head, ...images.map((image) => image.png)])
}

const tabs = []
for (const px of [16, 32, 48, 192]) tabs.push({ px, png: await tabIcon(px) })
for (const { px, png } of tabs) await writeFile(`${TAB}favicon-${px}.png`, png)
await writeFile(`${TAB}favicon.ico`, ico(tabs.filter(({ px }) => px <= 48)))
console.log('  wrote assets/favicon/favicon-{16,32,48,192}.png, favicon.ico')
