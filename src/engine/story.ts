import { BIRTH, rail } from './clock'
import { letters, type Finding, type Route } from './evidence'
import type { Campaign } from './campaign'

export const question =
  'I’m six. My teacher says there might be a whole planet covered in water. Could you send me a picture if you find one? I drew you a whale.'
export const memoryLines = {
  promise: [
    'I will look for one.',
    'I kept your question beside the telescope.',
    'I promised to look. Your whale has the best seat by the telescope.',
  ],
  sound: [
    'What does your ocean sound like?',
    'Will you let me hear the water where you live?',
    'I know what a whale sounds like. What does the water around it sound like where you live?',
  ],
  drawing: [
    'I would like to thank her.',
    'Your whale has been travelling with me.',
    'Thank you for the whale. I turn the page each morning so it can see the stars.',
  ],
} as const
export type Memory = keyof typeof memoryLines
export const thoughts = {
  near: 'Two marks now. I wonder what she will see in them.',
  middle: 'I am glad I looked twice.',
  far: 'It came back. The other part is still missing.',
}
export const reflections = {
  sound: ['I listened twice.', 'The second time I kept the sound of her coat.'],
  drawing: [
    'There are two of them now.',
    'I put both drawings beside my first picture of Earth. On the newer one, she drew me a star.',
  ],
  promise: [
    'She sent me a question back.',
    'I had thought a question was something to finish. I have made room beside the telescope for another.',
  ],
}
export interface Report {
  id: string
  recorded: number
  reaches: number
  text: string
  attachments: string[]
  memory: Memory
  finding: Finding
  image?: { kind: 'reconstruction'; observation: string; angle: number }
}
export interface Reply {
  id: string
  recorded: number
  reaches: number
  text: string
  rail: ReturnType<typeof rail>
  age: number
  attachment: Memory
  variant: string
  detail: string
  recipient: 'Amara'
}

export const annotations: Record<Finding, [number, string]> = {
  shared: [0, 'If both gases can do that, how do you tell which one it is?'],
  faded: [0, 'Where did the first mark go?'],
  pair: [1, 'Does the air over the harbour leave a mark like that too?'],
  partial: [1, 'Is that blank bit the part you want to see again?'],
  uncertain: [0, 'Would a longer look make this bit clearer?'],
}

export function reportText(run: Campaign) {
  const finding = run.observations.at(-1)!.finding
  const lines = memoryLines[run.memory!]
  return [
    letters[run.draft.uncertain ? 'uncertain' : finding],
    run.draft.picture ? 'I made a picture of one possibility. The colours are my guess.' : '',
    lines[run.draft.personal ? 1 : 2],
  ]
    .filter(Boolean)
    .join(' ')
}

const life = [
  [2248, 'I took your letter to school. My teacher read it twice.'],
  [2261, 'I work on the morning boat now. We leave before the gulls wake up.'],
  [2269, 'I still come to the pier after work.'],
  [2276, 'I brought my daughter to the pier to read your letter.'],
  [2288, 'My daughter has a boat of her own now. She brought me your letter.'],
  [2296, 'My granddaughter asked if you could see us waving. We waved anyway.'],
] as const

// A family handover is an authored event. Age alone never transfers a letter.
export function correspondent(
  year: number,
  assignment?: { handover?: number; unavailable?: number },
) {
  if (assignment?.handover !== undefined && year >= assignment.handover) return 'Family'
  if (assignment?.unavailable !== undefined && year >= assignment.unavailable) return 'Archive'
  return 'Amara'
}

export function answer(report: Report, reaches: number): Reply {
  const year = report.reaches
  const age = Math.floor(year - BIRTH)
  const where = rail(year)
  const chapter = life.findLast(([start]) => start <= year)!
  const intro =
    year === 2272
      ? 'I was six when I drew that whale. Today I turned thirty.'
      : `I was six when I drew that whale. I’m ${age} now.`
  const image = report.image ? 'I pinned your picture by the window. ' : ''
  const body = {
    sound:
      'That’s my coat hitting the microphone. The sea starts just after. ' +
      (where === 'iron'
        ? 'That little ringing sound is the rail. I hit it with my sleeve.'
        : 'They replaced the iron. I miss the little bell sound it made.'),
    promise: image + 'I circled the bit I don’t understand. I think you might like that.',
    drawing:
      image +
      'I tried again without looking at the first one. I thought your whale might like some company.',
  }
  return {
    recorded: year,
    reaches,
    age,
    recipient: 'Amara',
    id: report.id + '-reply',
    rail: where,
    attachment: report.memory,
    variant: [
      chapter[0],
      where,
      report.memory,
      report.finding,
      report.image ? 'image' : 'trace',
    ].join('/'),
    text: [intro, chapter[1], body[report.memory]].join(' '),
    detail:
      report.memory === 'promise'
        ? annotations[report.finding][1]
        : report.memory === 'sound'
          ? where === 'iron'
            ? 'Wind brushes her coat. A sleeve taps the rail. Metal rings. Two waves break and draw back over the shingle.'
            : 'Wind brushes her coat. No ring from the timber rail. Two waves break and draw back over the shingle.'
          : 'Two blue whales leap together. One gold star hangs over the water.',
  }
}

export const leads: Record<Route, { question: string; clue: string; options: [string, string][] }> =
  {
    near: {
      question: 'Could a different molecule fit?',
      clue: 'The two templates share A. Water adds B. The alternative adds C.',
      options: [
        [
          'Look again at A',
          'A would test whether the first mark repeats. Either gas could still explain it.',
        ],
        [
          'Cover B and C together',
          'B and C distinguish these two templates. Observing both together would let us compare them under the same conditions.',
        ],
      ],
    },
    middle: {
      question: 'Did the first reading capture noise?',
      clue: 'A weak feature could be noise or real change. An independent repeat could help.',
      options: [
        [
          'Repeat band A',
          'Repeated independent readings would tell us how often that mark appears. A longer series could separate variability from chance.',
        ],
        [
          'Check an empty patch of sky',
          'A control reading helps measure the background. We would still need to revisit the planet.',
        ],
      ],
    },
    far: {
      question: 'Which wavelength should we revisit?',
      clue: 'Band B helps distinguish a possible water pattern. C belongs to the alternative.',
      options: [
        [
          'Extend coverage of C',
          'That would test a different gas. A clear C alone cannot confirm water.',
        ],
        [
          'Observe B on another night',
          'A repeated B alongside A would support the water template. It could not show us a shore.',
        ],
      ],
    },
  }
