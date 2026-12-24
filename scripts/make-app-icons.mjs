// Regenerate the home screen icons from the two AVIF portraits:
//   assets/icons/apple-touch-icon.png   180   iOS home screen
//   assets/icons/app-{192,512}.png            manifest icons, purpose "any"
//   assets/icons/app-maskable-512.png         manifest icon, purpose "maskable"
//
// PRE-GENERATED and committed, like the og cards: the Cloudflare build does not
// run this. Re-run after changing the portraits:
//
//   node scripts/make-app-icons.mjs
//
// Needs `sharp` installed where Node can find it.
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const IMG = new URL('../assets/img/', import.meta.url).pathname
const OUT = new URL('../assets/icons/', import.meta.url).pathname

// Each portrait is half a face. Mirrored and joined at the cut edge they make the
// landing page's fused face: The Machine on the left, The Man on the right.
// `lift` brightens the shadows, which otherwise go black at icon size.
async function half(file, lift) {
  const { data, info } = await sharp(IMG + file).flop().removeAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i++) data[i] = Math.round(255 * (data[i] / 255) ** (1 / lift))
  return { input: data, raw: { width: info.width, height: info.height, channels: info.channels } }
}

const machine = await half('me-professional.avif', 1.35)
const man = await half('me-personal.avif', 1.1)
const seam = machine.raw.width
const face = await sharp({
  create: { width: seam + man.raw.width, height: machine.raw.height, channels: 3, background: '#030304' },
})
  .composite([{ ...machine, left: 0, top: 0 }, { ...man, left: seam, top: 0 }])
  .png()
  .toBuffer()

// Square crops centred on the seam. Maskable is looser, so eyes, mouth and jaw stay
// inside the central 80% circle that Android launchers never cut.
const CLOSE = { size: 760, top: 300 }
const LOOSE = { size: 858, top: 195 }

async function icon(name, px, { size, top }) {
  await sharp(face)
    .extract({ left: seam - size / 2, top, width: size, height: size })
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
