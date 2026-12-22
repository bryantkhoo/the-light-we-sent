import { cues, measure, type Cue, type Note, type Voice } from './music'

// A small polyphonic instrument, shared by the game and the offline listening test.
// Partials fade at different rates. A hammer adds a short, bright attack to the keys.
const spectra: Record<Voice, number[]> = {
  bow: [1, 0.39, 0.16, 0.07, 0.04, 0.015],
  felt: [1, 0.32, 0.078, 0.03],
  glass: [1, 0.06, 0.018, 0.026, 0.012],
  pluck: [1, 0.49, 0.23, 0.04, 0.02],
  bass: [1, 0.27, 0.11, 0.026],
}
export function instrument(ctx: BaseAudioContext, output: AudioNode) {
  const input = ctx.createGain()
  const room = ctx.createBiquadFilter()
  room.type = 'lowpass'
  room.frequency.value = 2600
  input.connect(output)
  input.connect(room)
  // Taps end in silence. No feedback or permanently running sources.
  for (const [time, pan, level] of [
    [0.087, -0.7, 0.16],
    [0.14, 0.64, 0.12],
    [0.36, 0.56, 0.105],
    [0.54, -0.6, 0.072],
    [0.89, 0.23, 0.038],
  ]) {
    const echo = ctx.createDelay()
    echo.delayTime.value = time
    const spread = ctx.createStereoPanner()
    spread.pan.value = pan
    const gain = ctx.createGain()
    gain.gain.value = level
    room.connect(echo).connect(spread).connect(gain).connect(output)
  }
  const waves = new Map<Voice, PeriodicWave>()
  function play(note: Note, start: number, pulse: number) {
    const { voice, pitch, pan, gain } = note
    const frequency = 440 * 2 ** ((pitch - 69) / 12)
    const t = start + note.at * pulse
    const length = note.length * pulse
    function partial(
      factor: number,
      volume: number,
      attack: number,
      duration: number,
      side: number,
      body = false,
    ) {
      const osc = ctx.createOscillator()
      if (body) {
        if (!waves.has(voice)) {
          const harmonics = [0, ...spectra[voice]]
          waves.set(
            voice,
            ctx.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics)),
          )
        }
        osc.setPeriodicWave(waves.get(voice)!)
      }
      osc.frequency.value = frequency * factor
      if (voice === 'bow') {
        osc.detune.setValueAtTime(side * 4, t)
        osc.detune.linearRampToValueAtTime(-side * 2.5, t + duration)
      }
      const spread = ctx.createStereoPanner()
      spread.pan.value = side
      const env = ctx.createGain()
      const envelope = env.gain
      envelope.setValueAtTime(0, t)
      envelope.linearRampToValueAtTime(volume, t + attack)
      if (voice === 'bow' || voice === 'bass') {
        envelope.linearRampToValueAtTime(volume * 0.61, t + duration * 0.65)
      } else {
        envelope.exponentialRampToValueAtTime(volume * 0.35, t + duration * 0.24)
      }
      envelope.exponentialRampToValueAtTime(0.00001, t + duration)
      envelope.linearRampToValueAtTime(0, t + duration + 0.015)
      osc.connect(env).connect(spread).connect(input)
      osc.start(t)
      osc.stop(t + duration + 0.02)
    }
    partial(
      1,
      gain,
      voice === 'bow' ? length * 0.31 : voice === 'bass' ? 0.12 : 0.009,
      length,
      pan,
      true,
    )
    if (voice === 'felt') {
      partial(2.002, gain * 0.22, 0.004, 0.36, pan)
      partial(3.015, gain * 0.071, 0.002, 0.14, pan)
    }
    if (voice === 'glass') partial(2.756, gain * 0.15, 0.006, length * 0.34, pan)
    if (voice === 'bow') partial(1.0031, gain * 0.48, length * 0.36, length, -pan)
  }
  return {
    play,
    fade() {
      input.gain.setTargetAtTime(0, ctx.currentTime, 0.1)
      // Leave this mixer connected only until the final reflection has died away.
      window.setTimeout(() => {
        input.disconnect()
        room.disconnect()
      }, 1800)
    },
  }
}

let context: AudioContext | undefined
let mix:
  | {
      main: GainNode
      score: GainNode
      duck: GainNode
      effects: GainNode
      signals: ReturnType<typeof instrument>
    }
  | undefined
let player: ReturnType<typeof instrument> | undefined
let cue: Cue = 'horizon'
let timer: number | undefined
let muted = true
let isHidden = false
let bar = 0
let due = 0
let pending: Note[] = []
const levels = { music: 75, effects: 85 }
export type Channel = keyof typeof levels
function volume(channel: Channel) {
  return (levels[channel] / 100) ** 1.55
}
export function mixLevel(channel: Channel, level: number) {
  levels[channel] = Math.max(0, Math.min(100, level))
  if (mix && context)
    (channel === 'music' ? mix.score : mix.effects).gain.setTargetAtTime(
      volume(channel),
      context.currentTime,
      0.025,
    )
}
function createMix(ctx: AudioContext) {
  const main = ctx.createGain()
  main.gain.value = 0
  main.connect(ctx.destination)
  const duck = ctx.createGain()
  const score = ctx.createGain()
  score.gain.value = volume('music')
  score.connect(duck).connect(main)
  const effects = ctx.createGain()
  effects.gain.value = volume('effects')
  effects.connect(main)
  return { main, score, duck, effects, signals: instrument(ctx, effects) }
}

// Only schedule the next fraction of a beat. On a scene change the old notes
// release while the new downbeat arrives, even on a very fast playthrough.
function schedule() {
  if (muted || isHidden || !context || !player) return
  const now = context.currentTime
  const pulse = cues[cue].pulse
  if (due + pulse * 6 < now) {
    due = now + 0.02
    pending = []
  }
  while (due <= now + 0.16) {
    if (!pending.length) pending = measure(cue, bar++).sort((a, b) => a.at - b.at)
    // A written rest occupies exactly one bar in the observatory.
    if (!pending.length) {
      due += pulse * 6
      continue
    }
    const next = pending[0]
    if (due + next.at * pulse > now + 0.16) break
    if (due + next.at * pulse >= now - 0.08) player.play(next, due, pulse)
    pending.shift()
    if (!pending.length) due += pulse * 6
  }
  timer = window.setTimeout(schedule, 65)
}
function reset() {
  window.clearTimeout(timer)
  player?.fade()
  player = undefined
  if (!context || !mix || muted || isHidden) return
  player = instrument(context, mix.score)
  due = context.currentTime + 0.035
  pending = []
  schedule()
}
export function setCue(next: Cue) {
  if (cue === next) return
  cue = next
  bar = 0
  reset()
}
export function silenceHidden(hidden: boolean) {
  if (isHidden === hidden) return
  isHidden = hidden
  if (!muted && context && mix) {
    mix.main.gain.setTargetAtTime(hidden ? 0 : 1, context.currentTime, 0.03)
    reset()
  }
}
export function enableSound(enabled: boolean, unavailable: () => void) {
  muted = !enabled
  if (enabled) {
    try {
      context ??= new AudioContext()
      mix ??= createMix(context)
      void context.resume().catch(() => {
        enableSound(false, unavailable)
        unavailable()
      })
    } catch {
      muted = true
      unavailable()
      return
    }
  }
  if (mix && context)
    mix.main.gain.setTargetAtTime(enabled && !isHidden ? 1 : 0, context.currentTime, 0.025)
  reset()
}

export function chime(notes: number[] = [74, 81], volume = 0.043) {
  if (muted || isHidden || !mix || !context) return
  const start = context.currentTime
  notes.forEach((pitch, i) =>
    mix!.signals.play(
      {
        pitch,
        at: i,
        length: 7,
        voice: 'glass',
        gain: volume,
        pan: i % 2 ? 0.23 : -0.23,
      },
      start,
      0.14,
    ),
  )
}

// The recording and the instruments have independent levels. Keep the recording
// at its current position if the player changes the mix while listening.
export function playClip(data: Float32Array<ArrayBuffer>, rate: number, offset: number) {
  if (!context || !mix || muted || offset >= data.length / rate) return
  const ctx = context
  const level = mix.duck.gain
  const buffer = ctx.createBuffer(1, data.length, rate)
  buffer.copyToChannel(data, 0)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const volume = ctx.createGain()
  volume.gain.setValueAtTime(0, ctx.currentTime)
  volume.gain.linearRampToValueAtTime(0.72, ctx.currentTime + 0.015)
  source.connect(volume).connect(mix.effects)
  level.setTargetAtTime(0.12, ctx.currentTime, 0.1)
  source.start(0, Math.max(0, offset))
  return () => {
    volume.gain.setTargetAtTime(0, ctx.currentTime, 0.005)
    source.stop(ctx.currentTime + 0.03)
    level.setTargetAtTime(1, ctx.currentTime, 0.21)
  }
}
