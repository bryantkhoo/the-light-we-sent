// Render the same instrument graph as the game, without a sound device or server.
// Run npm run listen -- /tmp/music to keep full stereo WAV files.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import { chromium } from '@playwright/test'
import { build } from 'vite'

const out = process.argv[2]
if (out) await mkdir(out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const page = await browser.newPage()
  for (const [name, entry] of [
    ['Score', 'src/art/score.ts'],
    ['Music', 'src/art/music.ts'],
  ]) {
    const compiled = await build({
      configFile: false,
      logLevel: 'error',
      build: { write: false, lib: { name, entry, formats: ['iife'] } },
    })
    await page.addScriptTag({ content: compiled[0].output[0].code })
  }
  const cues = await page.evaluate(() => Object.keys(Music.cues))
  for (const cue of cues) {
    const { data, ...info } = await page.evaluate(
      async ({ cue, output }) => {
        const rate = 44100
        const { pulse } = Music.cues[cue]
        const duration = 16 * 6 * pulse + 4.5
        const ctx = new OfflineAudioContext(2, Math.ceil(rate * duration), rate)
        const sound = Score.instrument(ctx, ctx.destination)
        for (let bar = 0; bar < 16; bar++) {
          for (const note of Music.measure(cue, bar)) sound.play(note, bar * pulse * 6, pulse)
        }
        const recording = await ctx.startRendering()
        const left = recording.getChannelData(0),
          right = recording.getChannelData(1)
        let peak = 0,
          energy = 0,
          stereo = 0,
          step = 0
        const pcm = new Int16Array(left.length * 2)
        for (let i = 0; i < left.length; i++) {
          peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
          step = Math.max(
            step,
            Math.abs(left[i] - (left[i - 1] ?? 0)),
            Math.abs(right[i] - (right[i - 1] ?? 0)),
          )
          energy += left[i] ** 2 + right[i] ** 2
          stereo += (left[i] - right[i]) ** 2
          pcm[i * 2] = Math.round(left[i] * 32767)
          pcm[i * 2 + 1] = Math.round(right[i] * 32767)
        }
        let data = ''
        if (output) {
          const bytes = new Uint8Array(pcm.buffer)
          for (let i = 0; i < bytes.length; i += 24576)
            data += btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)))
        }
        return {
          cue,
          duration,
          rate,
          peak,
          rms: Math.sqrt(energy / pcm.length),
          step,
          stereo: Math.sqrt(stereo / left.length),
          data,
        }
      },
      { cue, output: !!out },
    )
    console.log(
      info.cue,
      Object.fromEntries(
        Object.entries(info)
          .filter(([, v]) => typeof v === 'number')
          .map(([k, v]) => [k, Number(v.toFixed(5))]),
      ),
    )
    assert.ok(
      info.peak < 0.86 && info.rms > 0.003 && info.stereo > 0.001 && info.step < 0.1,
      'Check gain, silence, stereo field and transients',
    )
    if (out) {
      const pcm = Buffer.from(data, 'base64')
      const header = Buffer.alloc(44)
      header.write('RIFF')
      header.writeUInt32LE(pcm.length + 36, 4)
      header.write('WAVEfmt ', 8)
      header.writeUInt32LE(16, 16)
      header.writeUInt16LE(1, 20)
      header.writeUInt16LE(2, 22)
      header.writeUInt32LE(info.rate, 24)
      header.writeUInt32LE(info.rate * 4, 28)
      header.writeUInt16LE(4, 32)
      header.writeUInt16LE(16, 34)
      header.write('data', 36)
      header.writeUInt32LE(pcm.length, 40)
      await writeFile(join(out, cue + '.wav'), Buffer.concat([header, pcm]))
    }
  }
} finally {
  await browser.close()
}
