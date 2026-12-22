// Visual acceptance fixture. Run after npm run build. Output stays outside the game bundle.
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { preview } from 'vite'

const dir = process.argv[2] || 'test-results/rendering'
await mkdir(dir, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4179, strictPort: true } })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 810 },
    reducedMotion: 'reduce',
  })
  await page.goto('http://127.0.0.1:4179/')
  await page.getByRole('button', { name: 'Begin', exact: true }).waitFor()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.evaluate(async () => {
    await document.fonts.ready
    const art = document.querySelector('.cover-art')
    await art.decode()
    // Keep the same probe, controls, sun position, sky, field of view and title.
    const world = document.createElement('canvas')
    world.className = 'cover-art'
    art.after(world)
    art.hidden = true
    art.style.display = 'none'
    const c = world.getContext('2d')
    // Deterministic fBm height, cloud and city-light maps in the tangent patch.
    let seed = 1543
    function random() {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    const table = Float32Array.from({ length: 256 * 256 }, random)
    const lerp = (a, b, t) => a + (b - a) * t
    const v = (x, y) => table[(x & 255) + ((y & 255) << 8)]
    const noise = (x, y) => {
      const a = Math.floor(x),
        b = Math.floor(y)
      const dx = x - a,
        dy = y - b
      return lerp(lerp(v(a, b), v(a + 1, b), dx), lerp(v(a, b + 1), v(a + 1, b + 1), dx), dy)
    }
    const field = (x, y) => {
      let n = 0,
        w = 0.5
      for (let k = 0; k < 6; k++) {
        n += noise(x, y) * w
        w *= 0.51
        const tx = x * 1.73 - y
        y = x + y * 1.73
        x = tx
      }
      return n
    }
    const size = 1024
    const texture = new Uint8ClampedArray(size * size * 3)
    const clamp = (x) => Math.min(1, Math.max(0, x))
    for (let i = 0; i < size * size; i++) {
      const a = i % size,
        b = i >> 10
      const h = field(a * 0.009, b * 0.009)
      const cloud = field(a * 0.022 + h * 3 + 174, b * 0.024 + h * 4)
      texture[3 * i] = clamp((h - 0.4) * 6) * 100
      texture[3 * i + 1] = clamp((cloud - 0.54) * 6) * 155
      texture[3 * i + 2] = Math.abs(h - 0.475) < 0.018 && random() > 0.74 ? random() * 185 : 0
    }
    window.prepareSunrise = (w, method) => {
      const h = (w * 9) / 16
      world.width = w
      world.height = h
      c.imageSmoothingEnabled = true
      if (method === 'layered') {
        window.paintFrame = () => c.drawImage(art, 0, 0, w, h)
        return
      }
      // Orthographic rays intersect a sphere. Convert normals to texture coordinates.
      // Cache everything that remains constant as the planet rotates under the dawn.
      c.drawImage(art, 0, 0, w, h)
      const image = c.getImageData(0, 0, w, h)
      const pixels = image.data
      const entries = []
      const r = w * 2.04,
        y0 = h * 0.747
      for (let y = Math.floor(h * 0.67); y < h; y++)
        for (let x = 0; x < w; x++) {
          const nx = (x + 0.5 - w * 0.5) / r,
            ny = (y + 0.5 - y0 - r) / r
          const d = Math.hypot(nx, ny)
          const dz = ((d - 1) * r * 480) / w
          const horiz = (x + 0.5 - w * 0.5) / w
          const sun = Math.exp(-Math.abs(horiz) * 15)
          const glow = Math.exp(-Math.abs(dz) * 0.31)
          const rim = Math.exp(-Math.abs(dz) * 1.25)
          const flare = Math.exp(-Math.hypot(224 * horiz, dz) * 0.32)
          const k = 4 * (y * w + x)
          if (d > 1) {
            const f = clamp((dz - 3) / 10)
            pixels[k] = lerp(10, pixels[k], f) + sun * glow * 238 + flare * 285 + rim * 67
            pixels[k + 1] = lerp(8, pixels[k + 1], f) + sun * glow * 87 + flare * 260 + rim * 69
            pixels[k + 2] = lerp(31, pixels[k + 2], f) + glow * 39 + flare * 174 + rim * 125
            continue
          }
          const nz = Math.sqrt(1 - d * d)
          const latitude = Math.asin(nx)
          const longitude = Math.atan2(nz, -ny)
          const x0 = Math.floor((size * (latitude + 0.37)) / 0.74)
          const v0 = Math.floor((size * longitude) / 0.49)
          const light = clamp((-ny * 0.075 - nz) * 13)
          const atmosphere = Math.exp(-nz * 12)
          const haze = clamp(atmosphere * 0.45 + light * 0.6)
          const a = glow * sun
          const red = 8 + 88 * haze + 142 * a + rim * 99 + flare * 257
          const green = 10 + 96 * haze + 92 * a + rim * 78 + flare * 251
          const blue = 33 + 185 * haze + 45 * a + rim * 109 + flare * 185
          const boost = 0.22 + light * 0.68 + sun * atmosphere * 0.7
          entries.push({ k, x0, row: v0 * size, red, green, blue, boost })
        }
      window.paintFrame = (step) => {
        for (const e of entries) {
          const i = 3 * (e.row + ((e.x0 + step) & 1023)),
            k = e.k
          const ground = texture[i],
            cloud = texture[i + 1],
            city = texture[i + 2]
          const tone = (ground * 0.28 + cloud) * e.boost
          pixels[k] = e.red + tone * 1.1 + city
          pixels[k + 1] = e.green + tone * 0.71 + city * 0.52
          pixels[k + 2] = e.blue + tone * 1.29 + city * 0.15
        }
        c.putImageData(image, 0, 0)
      }
    }
  })
  const rows = []
  const sample = async (kind, width) => {
    const result = await page.evaluate(
      async ({ kind, width }) => {
        const live = kind === 'rotate'
        const slider = document.querySelector('input[aria-label="Rotate model"]')
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
        if (!live) window.prepareSunrise(width, kind)
        const times = [],
          draw = []
        let last
        for (let i = 0; i <= 90; i++) {
          const now = await new Promise(requestAnimationFrame)
          if (i > 10) times.push(now - last)
          last = now
          const start = performance.now()
          if (!live) window.paintFrame(i)
          else {
            set.call(slider, String(i * 2))
            slider.dispatchEvent(new Event('input', { bubbles: true }))
          }
          if (i > 10) draw.push(performance.now() - start)
        }
        if (live && slider.value !== '180') throw new Error('Rotation did not finish')
        const median = (arr, p = 0.5) =>
          +arr.sort((a, b) => a - b)[Math.ceil(arr.length * p) - 1].toFixed(2)
        return {
          kind,
          width,
          frames: times.length,
          ms: median(times),
          p95: median(times, 0.95),
          fps: +((1000 * times.length) / times.reduce((a, b) => a + b)).toFixed(1),
          drawMs: median(draw),
        }
      },
      { kind, width },
    )
    if (kind !== 'rotate') await page.evaluate(() => window.paintFrame(0))
    await page.screenshot({ path: join(dir, kind + '-' + width + '.png') })
    console.log(result)
    rows.push(result)
  }
  for (const w of [480, 640]) for (const method of ['layered', 'sphere']) await sample(method, w)
  await page.reload()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('Import journey').setInputFiles('docs/examples/meridian.json')
  await page.getByRole('button', { name: 'Import as new journey' }).click()
  await page.getByRole('button', { name: 'Atlas', exact: true }).click()
  await page.getByRole('button', { name: /View layers/ }).click()
  await page.getByRole('button', { name: 'Reconstruction', exact: true }).click()
  await page.locator('dialog canvas.globe[data-ready=true]').waitFor()
  await sample('rotate', 256)
  if (!(await page.getByRole('dialog').innerText()).includes('180°'))
    throw new Error('Missing saved angle')
  await page.reload()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Atlas', exact: true }).click()
  await page.getByRole('button', { name: /View layers/ }).click()
  await page.getByRole('button', { name: 'Reconstruction', exact: true }).click()
  if (!(await page.getByRole('dialog').innerText()).includes('180°'))
    throw new Error('Angle after reload')
  await writeFile(
    join(dir, 'timings.json'),
    JSON.stringify({ version: browser.version(), rows }, null, 2),
  )
} finally {
  await browser.close()
  await server.close()
}
