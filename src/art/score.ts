// A slow, generative score. Start only from an explicit gesture.
let context: AudioContext | undefined
let master: GainNode | undefined
let timer: number | undefined
let muted = true
let chord = 0
export function enableSound(enabled: boolean, unavailable: () => void) {
  muted = !enabled
  if (enabled) {
    try {
      context ??= new AudioContext()
    } catch {
      muted = true
      unavailable()
      return
    }
    if (!master) {
      master = context.createGain()
      master.connect(context.destination)
    }
    void context.resume().catch(() => {
      enableSound(false, unavailable)
      unavailable()
    })
    if (timer === undefined) playChord()
  }
  if (master && context) master.gain.setTargetAtTime(enabled ? 1 : 0, context.currentTime, 0.04)
  if (!enabled) {
    window.clearTimeout(timer)
    timer = undefined
  }
}
// Use the same gesture-unlocked context as the score. Duck the score while
// Amara's microphone is live, including when listening from the Atlas.
export function playClip(data: Float32Array<ArrayBuffer>, rate: number, offset: number) {
  if (!context || !master || muted || offset >= data.length / rate) return
  const ctx = context
  const level = master.gain
  const buffer = ctx.createBuffer(1, data.length, rate)
  buffer.copyToChannel(data, 0)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const volume = ctx.createGain()
  volume.gain.value = 0
  volume.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 0.015)
  source.connect(volume).connect(ctx.destination)
  level.setTargetAtTime(0.18, ctx.currentTime, 0.1)
  source.start(0, Math.max(0, offset))
  return () => {
    volume.gain.setTargetAtTime(0, ctx.currentTime, 0.005)
    source.stop(ctx.currentTime + 0.03)
    level.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.16)
  }
}
function playChord() {
  if (muted) return
  const chords = [
    [38, 57, 64, 69],
    [35, 54, 62, 69],
    [31, 50, 57, 66],
    [33, 52, 59, 62],
    [35, 57, 62, 66],
    [31, 54, 59, 69],
    [38, 57, 64, 66],
    [33, 55, 62, 64],
  ]
  const notes = chords[chord % chords.length]
  notes.forEach((n, i) => {
    tone(n, i * 0.42, 10, 0.035 - i * 0.006, 3.5)
    tone(n + 0.05, i * 0.42, 12, 0.024 - i * 0.004, 4)
  })
  tone(notes[3] + 12, 3.2, 4, 0.01, 0.025)
  if (chord % 2) tone(notes[2] + 12, 5.7, 4, 0.018, 0.03)
  chord++
  timer = window.setTimeout(playChord, 8100)
}

export function chime(notes = [74, 81]) {
  if (!muted) notes.forEach((n, i) => tone(n, i * 0.18, 2.5, 0.045, 0.012))
}

function tone(note: number, delay: number, duration: number, level: number, attack: number) {
  if (!context || !master) return
  const start = context.currentTime + delay
  const osc = context.createOscillator()
  const env = context.createGain()
  osc.connect(env).connect(master)
  osc.frequency.value = 440 * 2 ** ((note - 69) / 12)
  env.gain.setValueAtTime(0, start)
  env.gain.linearRampToValueAtTime(level, start + attack)
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.start(start)
  osc.stop(start + duration + 0.01)
}
