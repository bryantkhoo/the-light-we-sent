import type { Campaign } from '../engine/campaign'

// First Light • original score in 6/8. Pitch is MIDI, time is in eighths.
// The rising fourth and two steps in "Horizon" return, in half time, at the pier.
export const cues = {
  horizon: { name: 'Blue edge', pulse: 0.41 },
  flight: { name: 'Eleven thousand rains', pulse: 0.29 },
  glass: { name: 'A second shadow', pulse: 0.35 },
  letter: { name: 'A whale in the post', pulse: 0.46 },
  wait: { name: 'Eight summers', pulse: 0.43 },
  shore: { name: 'The iron rail', pulse: 0.49 },
} as const
export type Cue = keyof typeof cues
export type Voice = 'bow' | 'felt' | 'glass' | 'pluck' | 'bass'
export type Note = {
  voice: Voice
  pitch: number
  at: number
  length: number
  gain: number
  pan: number
}
export function cueFor(stage?: Campaign['stage']): Cue {
  switch (stage) {
    case 'cruise':
    case 'arrival':
    case 'transit':
      return 'flight'
    case 'curve':
    case 'kepler':
    case 'orbit':
    case 'spectrum':
    case 'review':
      return 'glass'
    case 'letter':
    case 'compose':
      return 'letter'
    case 'decide':
    case 'discovery':
      return 'wait'
    case 'coda':
    case 'atlas':
      return 'shore'
    default:
      return 'horizon'
  }
}

// Bass, open fifth or tenth, two inner parts, upper extension.
// Passing bass notes give the same melody a different centre in each movement.
const changes = {
  D: [38, 45, 54, 57, 64],
  A: [37, 45, 52, 59, 64],
  B: [35, 42, 50, 57, 66],
  G: [31, 43, 50, 59, 66],
  E: [40, 47, 55, 62, 66],
  F: [42, 49, 54, 57, 64],
  S: [33, 45, 52, 59, 62],
  C: [36, 43, 52, 59, 62],
  T: [33, 40, 52, 57, 61],
  H: [42, 45, 50, 57, 62],
} as const
const harmony: Record<Cue, string> = {
  horizon: 'DABGGHESDAGFBGSD',
  flight: 'GBDAGHEETBDAGGST',
  glass: 'BFGHEBSABFEGCEST',
  letter: 'DHEAGDSTDHEAGGSD',
  wait: 'BEGFSABACGEDBGST',
  shore: 'DAGGBFHSEHDAGGSD',
}

// Each row is a bar. Zero leaves the previous note to ring.
// The second half answers the first phrase. The observatory leaves space for the controls.
const themes: Record<Cue, number[][]> = {
  horizon: [
    [69, 0, 0, 74, 76, 78],
    [76, 0, 0, 0, 73],
    [71, 0, 0, 69, 0, 66],
    [67],
    [],
    [66, 69, 0, 74],
    [71, 0, 0, 67, 66],
    [64],
  ],
  flight: [
    [71, 0, 74, 78],
    [78, 0, 81, 78, 0, 76],
    [74, 0, 0, 69, 0, 66],
    [64],
    [67, 0, 71, 74, 0, 76],
    [78, 0, 76, 74],
    [71, 0, 0, 67],
    [66, 64],
  ],
  glass: [[66, 0, 0, 0, 69], [], [67, 0, 0, 71], [], [64, 0, 0, 0, 66], [62], [], []],
  letter: [
    [69, 0, 74, 76],
    [78, 0, 0, 76, 0, 74],
    [71, 0, 0, 0, 69],
    [73],
    [71, 0, 0, 74, 76],
    [74, 0, 0, 69],
    [64, 0, 0, 67],
    [69],
  ],
  wait: [
    [66, 0, 0, 71],
    [67, 0, 0, 66, 64],
    [62],
    [],
    [64, 0, 0, 69],
    [73, 0, 0, 71, 69],
    [66, 0, 0, 62],
    [64],
  ],
  shore: [[69], [74, 0, 0, 0, 76], [78, 0, 0, 76], [74], [71, 0, 0, 69], [66, 0, 0, 64], [62], []],
}
const answer = [
  [64, 0, 67, 71],
  [69, 0, 66, 62],
  [64, 0, 0, 69, 0, 74],
  [73],
  [71, 0, 0, 67, 0, 69],
  [74, 0, 0, 0, 71],
  [69, 0, 0, 64],
  [62],
]

export function measure(cue: Cue, index: number): Note[] {
  const bar = index % 16
  const turn = Math.floor(index / 16) % 3
  const [bass, low, inner, middle, high] = changes[harmony[cue][bar] as keyof typeof changes]
  const lab = cue === 'glass',
    flying = cue === 'flight',
    shore = cue === 'shore'
  const bowed = cue !== 'letter' && !lab
  const notes: Note[] = []
  function add(voice: Voice, pitch: number, at: number, length: number, gain: number, pan = 0) {
    notes.push({ voice, pitch, at, length, gain, pan })
  }
  if (!lab || bar % 2 === 0) add('bass', bass, 0, flying ? 4.8 : 7.8, lab ? 0.044 : 0.069)
  if (bowed || (bar > 7 && !lab)) {
    add('bow', inner, 0, 8.3, 0.029, -0.43)
    add('bow', middle, 0.35, 7.8, 0.025, 0.38)
    if (bar > 3) add('bow', high, 0.65, 7.5, 0.017, 0.16)
  }
  if (flying) {
    const ripple =
      bar % 4 === 3 ? [low, inner, high, middle] : [low, middle, inner, high, middle, inner]
    ripple.forEach((pitch, i) =>
      add('pluck', pitch, i, 3.6, i % 3 ? 0.029 : 0.051, ((i % 3) - 1) * 0.56),
    )
    if (bar % 4 !== 3) add('bass', bass + 12, 3, 2.7, 0.03)
  } else if (lab) {
    if (bar % 4 !== 3) {
      add('pluck', middle, 1, 2.8, 0.027, -0.46)
      add('pluck', high, 3.5, 3.6, 0.023, 0.52)
    }
    if (turn === 1 && bar % 4 === 1) add('glass', high + 12, 5, 5, 0.015, 0.48)
  } else {
    add('felt', low, 0, 6, 0.046, -0.31)
    if (bar !== 15) {
      add('felt', inner, 1.07, 4.5, 0.035, -0.15)
      add('felt', bar % 2 ? middle : high, 3, 4.6, 0.029, 0.23)
      if (cue === 'letter' || turn === 2) add('felt', middle, 4.04, 3.8, 0.02, 0.4)
    }
  }
  const phrase = bar < 8 || lab ? themes[cue][bar % 8] : answer[bar - 8]
  if (turn !== 1 || bar > 3) {
    phrase.forEach((pitch, i) => {
      if (!pitch) return
      const quiet = i % 3 !== 0
      add(
        lab || flying ? 'glass' : 'felt',
        pitch,
        i + (quiet ? 0.04 : 0),
        shore ? 7.5 : 5.1,
        (lab ? 0.024 : flying ? 0.037 : 0.072) * (quiet ? 0.73 : 1),
        0.1,
      )
      if ((shore || turn === 2) && !quiet && pitch <= 74)
        add('glass', pitch + 12, i + 0.07, 6, 0.01, -0.47)
    })
  } else if (bar % 2) {
    add('glass', high + 12, 4, 6, 0.017, 0.5)
  }
  return notes
}
