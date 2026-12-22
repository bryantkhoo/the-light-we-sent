import type { Finding } from './evidence'
import type { Report } from './story'

export const question =
  'Lumen, have you found any oceans yet? If you find a planet that’s all sea, can you send me a picture? I drew you a whale. I only had one blue so the water is the same colour.'
export const memoryLines = {
  promise: [
    'I’ll keep looking, Amara.',
    'I keep your question beside the telescope. I’ll keep looking.',
    'Next time I turn the telescope, I’ll look for the blue you used.',
  ],
  sound: [
    'What does your ocean sound like?',
    'Would you record a little of your sea for me? Even ten seconds.',
    'I have eleven thousand recordings of rain. Could you send me one of your sea?',
  ],
  drawing: [
    'I’d like to thank her for the whale.',
    'Thank you for the whale. I turn the page each morning so it can see the stars.',
    'I saved your whale beside my first picture of Earth. You chose exactly the right blue.',
  ],
} as const
export const thoughts = {
  near: 'There’s a second mark. I nearly wrote “water” before I finished measuring it.',
  middle: 'I had a whole sentence ready for that mark. Now I have to cross it out.',
  far: 'Eight years for another look, and the part I wanted most is missing.',
}
export const reflections = {
  sound: [
    'I listened twice.',
    'The first time I cut out the rustle of her coat. The second time I put it back.',
  ],
  drawing: [
    'There are two of them now.',
    'Her whales have grown. I counted the birds in both drawings. Still three.',
  ],
  promise: [
    'She wrote in the margin.',
    'I’ve been keeping a list of questions for Earth. This is the first one in someone else’s handwriting.',
  ],
}

export const letters: Record<Finding, string> = {
  uncertain:
    'I can’t tell what’s in the air yet. I’m sending you the readings so we can puzzle over them together.',
  shared:
    'I found a little dent in the starlight. Two gases could have made it. I can’t tell which one yet.',
  pair: 'Two marks in the starlight fit water vapour. Even a dry world can have a little water in its air. I can’t see a sea from here.',
  faded:
    'I looked twice. There’s a dent in the first line that’s gone from the second. I’ve sent you both.',
  partial:
    'The first mark came back. There’s a gap where I hoped to see the second. I missed that part of the light.',
}
export const picture = 'I drew one way the planet might look. The colours are my guess.'

export const life = [
  [2248, 'I ran all the way back to my old school with your letter. Miss Rao still has my desk.'],
  [
    2261,
    'I work the morning boat now. I read your letter on the first run, before the gulls woke up.',
  ],
  [2269, 'I had to sit down on the pier when I saw who it was from.'],
  [
    2276,
    'My daughter read your letter out loud on the pier. She stopped at every full stop, just like I taught her.',
  ],
  [
    2288,
    'My daughter brought your letter off her boat. For a moment I thought it was addressed to her.',
  ],
  [2296, 'My granddaughter asked if you could see us waving. We waved anyway.'],
] as const

export function personalReply(report: Report, where: 'iron' | 'timber') {
  const image = report.image ? 'Your picture’s in my kitchen window. ' : ''
  switch (report.memory) {
    case 'sound':
      return (
        image +
        (where === 'iron'
          ? 'That’s my coat against the microphone. Then a little bell sound. I knocked the iron rail with my sleeve. The rest is the sea.'
          : 'That rustle is my coat. I tapped the rail for you, but they’ve put in timber. The old one used to ring. Here’s the sea.')
      )
    case 'promise':
      return (
        image +
        'I’ve circled something on your copy. I know how long an answer takes now. I can wait.'
      )
    case 'drawing':
      return (
        image +
        'I bought a whole box of blues and drew you another whale. I put a little one in too, for company.'
      )
  }
}
