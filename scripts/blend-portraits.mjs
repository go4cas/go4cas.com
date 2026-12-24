// Blend the join between the two half portraits, so that the fused face on the landing
// page (and in the icons) has no line down the middle:
//   assets/img/me-professional{,-600,-400}.avif   The Machine
//   assets/img/me-personal{,-600,-400}.avif       The Man
//
// The two photos were lit and coloured differently, so skin tone and brightness jump
// where they meet. For each row this works out that jump and eases both halves to a
// shared tone at the cut edge, fading the change out with distance. Broad differences
// (skin tone) fade out slowly and fine ones (a nostril, a lip line) within a few pixels.
// It scales the existing pixels, so skin texture stays sharp. Nothing is blurred.
//
// PRE-GENERATED and committed: the Cloudflare build does not run this. It reads the
// untouched portraits in design/portraits/, so it is safe to re-run. Then re-run
// scripts/make-app-icons.mjs, which builds the icons from the result.
//
//   node scripts/blend-portraits.mjs
//
// Needs `sharp` installed where Node can find it.
import sharp from 'sharp'

const SRC = new URL('../design/portraits/', import.meta.url).pathname
const OUT = new URL('../assets/img/', import.meta.url).pathname

// Row smoothing (sigma, px) paired with how far from the cut edge the correction reaches
// (px): `tone` for brightness, `tint` for colour. The Machine's pinker skin needs its tint
// eased over a wider area than its brightness.
const BANDS = [
  { sigma: 45, tone: 100, tint: 190 },
  { sigma: 14, tone: 60, tint: 60 },
  { sigma: 4, tone: 22, tint: 22 },
  { sigma: 0, tone: 7, tint: 7 },
]
const EDGE = 5 // columns averaged to read the tone at the cut edge
const FLOOR = 6 // keeps near-black rows from producing huge ratios
// How much of the jump each half takes. The Machine takes more, so The Man stays natural,
// except where The Machine is the darker one (its collar against the neck): brightening
// that much would make the metal glow.
const machineShare = (jump) => (jump < 0 ? 0.6 : 0.25)

// The files are stored unmirrored: the cut edge (the centre of the face) is the left edge
// of The Machine and the right edge of The Man. `at` finds a pixel by its distance d from it.
async function load(name, cutOnLeft) {
  const { data, info } = await sharp(`${SRC}${name}.avif`)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const { width, height } = info
  const at = (y, d, c) => (y * width + (cutOnLeft ? d : width - 1 - d)) * 3 + c
  // The outermost two columns carry a cutting artefact (light on The Machine, dark on The
  // Man) that shows as a hairline. Replace them with a mirror of the next two.
  for (let y = 0; y < height; y++) {
    for (let c = 0; c < 3; c++) {
      data[at(y, 0, c)] = data[at(y, 3, c)]
      data[at(y, 1, c)] = data[at(y, 2, c)]
    }
  }
  return { name, data, width, height, at }
}

function smooth(values, sigma) {
  if (!sigma) return values
  const r = Math.ceil(sigma * 3)
  const kernel = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma ** 2)))
  return values.map((_, y) => {
    let sum = 0
    let weight = 0
    for (let k = -r; k <= r; k++) {
      const v = values[y + k]
      if (v === undefined) continue
      sum += v * kernel[k + r]
      weight += kernel[k + r]
    }
    return sum / weight
  })
}

// 1 at the cut edge, easing to 0 at `reach`.
const fade = (d, reach) => (d >= reach ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * d) / reach))

const edgeTone = (half, c) =>
  Array.from({ length: half.height }, (_, y) => {
    let sum = 0
    for (let d = 0; d < EDGE; d++) sum += half.data[half.at(y, d, c)]
    return Math.log(sum / EDGE + FLOOR)
  })

const machine = await load('me-professional', true)
const man = await load('me-personal', false)

// The jump per row and channel (log scale), split into bands from broad to fine.
const jumps = [0, 1, 2].map((c) => {
  const manTone = edgeTone(man, c)
  let rest = edgeTone(machine, c).map((v, y) => manTone[y] - v)
  return BANDS.map(({ sigma }) => {
    const band = smooth(rest, sigma)
    rest = rest.map((v, y) => v - band[y])
    return band
  })
})

const REACH = Math.max(...BANDS.flatMap(({ tone, tint }) => [tone, tint]))
// Smoothed, so the split never flips abruptly from one row to the next.
const shares = smooth(jumps[1][0].map(machineShare), 30)

for (let y = 0; y < machine.height; y++) {
  const share = shares[y]
  for (const [half, amount] of [[machine, share], [man, share - 1]]) {
    for (let d = 0; d < REACH; d++) {
      const shift = [0, 0, 0]
      BANDS.forEach(({ tone, tint }, b) => {
        const jump = jumps.map((bands) => bands[b][y])
        const grey = (jump[0] + jump[1] + jump[2]) / 3
        for (let c = 0; c < 3; c++) shift[c] += grey * fade(d, tone) + (jump[c] - grey) * fade(d, tint)
      })
      for (let c = 0; c < 3; c++) {
        const i = half.at(y, d, c)
        half.data[i] = Math.max(0, Math.min(255, Math.round((half.data[i] + FLOOR) * Math.exp(amount * shift[c]) - FLOOR)))
      }
    }
  }
}

const avif = { quality: 60, effort: 5 }
await Promise.all(
  [machine, man].flatMap(({ name, data, width, height }) =>
    [['', width, height], ['-600', 293, 1200], ['-400', 195, 800]].map(async ([suffix, w, h]) => {
      const file = `${name}${suffix}.avif`
      await sharp(data, { raw: { width, height, channels: 3 } }).resize(w, h, { fit: 'fill' }).avif(avif).toFile(OUT + file)
      console.log(`  wrote assets/img/${file}`)
    }),
  ),
)
