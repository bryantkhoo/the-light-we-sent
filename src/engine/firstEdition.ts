// First edition of the correspondence. Kept for offline saves and in-flight letters.
// Never revise a line here. The save verifier replays the player's exact edition.
import type { Report } from './story'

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
export const picture = 'I made a picture of one possibility. The colours are my guess.'
export { letters } from './evidence'

export const life = [
  [2248, 'I took your letter to school. My teacher read it twice.'],
  [2261, 'I work on the morning boat now. We leave before the gulls wake up.'],
  [2269, 'I still come to the pier after work.'],
  [2276, 'I brought my daughter to the pier to read your letter.'],
  [2288, 'My daughter has a boat of her own now. She brought me your letter.'],
  [2296, 'My granddaughter asked if you could see us waving. We waved anyway.'],
] as const

export function personalReply(report: Report, where: 'iron' | 'timber') {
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
  return body[report.memory]
}
