import { BIRTH, rail } from './clock'
import type { Finding, Route } from './evidence'
import type { Campaign } from './campaign'
import * as earlier from './firstEdition'
import * as current from './secondEdition'
export { memoryLines, reflections, thoughts, question } from './secondEdition'

export const currentStory = 'first-light-2'
export type Story = 'first-light-1' | typeof currentStory
export type Memory = keyof typeof current.memoryLines

export function edition(story: Story) {
  return story === 'first-light-1' ? earlier : current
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
  const words = edition(run.story)
  const lines = words.memoryLines[run.memory!]
  return [
    words.letters[run.draft.uncertain ? 'uncertain' : finding],
    run.draft.picture ? words.picture : '',
    lines[run.draft.personal ? 1 : 2],
  ]
    .filter(Boolean)
    .join(' ')
}

// A family handover is an authored event. Age alone never transfers a letter.
export function correspondent(
  year: number,
  assignment?: { handover?: number; unavailable?: number },
) {
  if (assignment?.handover !== undefined && year >= assignment.handover) return 'Family'
  if (assignment?.unavailable !== undefined && year >= assignment.unavailable) return 'Archive'
  return 'Amara'
}

export function answer(report: Report, reaches: number, story: Story = currentStory): Reply {
  const year = report.reaches
  const age = Math.floor(year - BIRTH)
  const where = rail(year)
  const words = edition(story)
  const chapter = words.life.findLast(([start]) => start <= year)!
  const intro =
    year === 2272
      ? 'I was six when I drew that whale. Today I turned thirty.'
      : `I was six when I drew that whale. I’m ${age} now.`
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
    text: [intro, chapter[1], words.personalReply(report, where)].join(' '),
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
