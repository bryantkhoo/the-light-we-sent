// The offline manual is independent of the story calendar. No future mail or Earth events.
export const groups = [
  'Travel and signals',
  'Stars and orbits',
  'Light and gases',
  'Evidence',
] as const
type Lesson = {
  section: (typeof groups)[number]
  title: string
  words: string
  answer: string
  notice: string
  try: string
  result: string
  deeper: string
  limit: string
}
export const topics = {
  earth: {
    section: groups[2],
    title: 'Why does the edge glow?',
    words: 'earth limb blue atmosphere air sky sunlight',
    answer:
      'Sunlight scatters in the air. Seen from the side, the atmosphere looks like a thin glowing line around Earth.',
    notice: 'Look for a narrow glow above the clouds.',
    try: 'Mark the thin edge',
    result:
      'That band wraps around the solid planet. Sunlight has passed through more air along this slanting path.',
    deeper:
      'Shorter visible wavelengths scatter more strongly in clear air. Particles and clouds scatter light too. Light that has travelled through a lot of air can look redder.',
    limit: 'Its colour alone cannot tell us every gas in the atmosphere.',
  },
  venus: {
    section: groups[2],
    title: 'What does colour tell us?',
    words: 'venus compare lines clouds air atmosphere absorption reference',
    answer:
      'Two worlds can have bright clouds and very different gases underneath. The gases remove some colours from the light. We can look for those missing colours.',
    notice:
      'Two practice spectra lie on top of each other. The gold line is Venus. The dotted one is Earth.',
    try: 'Hide Venus',
    result:
      'The central dip on Earth is shallower. Light in band B is absorbed more strongly in our Venus example.',
    deeper:
      'A spectrometer separates wavelengths. Different molecules can absorb some of the same wavelengths. Astronomers look for whole patterns.',
    limit: 'These practice bands illustrate comparison. They are not laboratory wavelengths.',
  },
  map: {
    section: groups[0],
    title: 'How far is a light-year?',
    words: 'distance stars delay travel cruise speed 0.2 c',
    answer:
      'A light-year measures distance. Light crosses one light-year in a year. Lumen travels at a fifth of light speed.',
    notice: 'Imagine a star four light-years away. Each tick is one light-year.',
    try: 'Advance four years',
    result:
      'Light has reached the star. Lumen has travelled just 0.8 light-years. The full trip takes 20 years.',
    deeper:
      'For a constant speed, divide the distance by the speed. Four divided by 0.2 gives twenty. A light-year is about 9.46 trillion kilometres.',
    limit:
      'All dates use an Earth clock. Acceleration, relativity and stellar motion are outside this model.',
  },
  signal: {
    section: groups[0],
    title: 'When does the ring reach Lumen?',
    words: 'mail delay time speed light wave contact interception drawing',
    answer:
      'A signal spreads at light speed. The ring shows a slice of the expanding sphere. A letter arrives when that sphere reaches the receiver.',
    notice: 'In this example, a message leaves Earth while Lumen is already 9.6 light-years away.',
    try: 'Follow the ring for 12 years',
    result:
      'Light travels 12 light-years. Lumen travels another 2.4. They meet exactly at the 12-light-year mark.',
    deeper:
      'A wave emitted at 12 light-years in 2260 still reaches Earth in 2272 if Lumen flies on. The centre of the wave stays where it was emitted. A reply must intercept Lumen’s new path.',
    limit: 'A forecast can show an arrival time. It cannot tell us what a reply will say.',
  },
  reply: {
    section: groups[0],
    title: 'How old is Amara when my letter arrives?',
    words:
      'age birthday time wait eight years letters delay distance observation window two dates replay Amara',
    answer:
      'The date on a letter tells you when it was written. Birthdays keep passing on Earth while the letter travels. Waiting for another observation adds eight more years.',
    notice: 'Compare the year a letter leaves Lumen with the year it reaches Earth.',
    try: 'Add one observation window',
    result:
      'The send date and the Earth date both move eight years later. The travel time for the signal stays the same.',
    deeper:
      'At 12 light-years from Earth, the light I see today left home 12 years ago. If Amara writes on her 30th birthday, she’ll be 42 when I read it. My answer takes another 12 years to reach her.',
    limit:
      'Eight years represents waiting for good observing conditions in this story. It is independent of the planet’s orbit. More data can weaken an earlier claim.',
  },
  sky: {
    section: groups[1],
    title: 'Where is Earth?',
    words: 'home stars sun sky brightness position apparent magnitude solar system parallax',
    answer:
      'The marked light is our Sun. Earth is so close to it in this view that both fit inside one pixel. Looking back means seeing light that left home years ago.',
    notice:
      'Hold out your thumb. Close one eye, then the other. Your thumb seems to move more than the distant wall.',
    try: 'Switch observing positions',
    result:
      'The nearer star shifts farther than the distant one in this example. Astronomers call this apparent shift parallax.',
    deeper:
      'Twice as far away, the same star appears about a quarter as bright. For reliable nearby stars, distance in parsecs is approximately 1,000 divided by parallax in milliarcseconds. One parsec is about 3.26 light-years.',
    limit:
      'The sky chart uses a fixed selection from Gaia DR3 at epoch 2016.0. It omits dust, star motion and many stars. The orbit diagram is schematic.',
  },
  curve: {
    section: groups[1],
    title: 'Why does a star dim?',
    words: 'star brightness planet photometer transit dip light curve flux',
    answer:
      'A planet can block a little starlight while crossing in front of a star. Astronomers call this a transit. Repeated dips tell us when to look again.',
    notice:
      'On the practice curve, the star is slightly dimmer on day 1. Look for another low point.',
    try: 'Mark day 5',
    result: 'Those dips are four days apart. Four days after day 5, the star dims again on day 9.',
    deeper:
      'Relative flux compares each reading with a typical brightness. A value of 0.99 means 99% of the reference light reached us. On the Kepler chart the reference is the median of valid readings.',
    limit:
      'An eclipsing pair of stars can cause dips too. A regular pattern alone cannot confirm a planet.',
  },
  period: {
    section: groups[1],
    title: 'How do I line up the dips?',
    words: 'period folding phase cycle alias interval repetition photometer dips',
    answer:
      'Imagine cutting the time series into equal strips and stacking them. A repeating dip lines up when the strips have the right length. This is called folding.',
    notice:
      'Try a two-day cycle on the teaching star. Days 1, 5 and 9 are dim. Days 3 and 7 land in the same phase but stay bright.',
    try: 'Fold at four days',
    result:
      'The three dips line up without bright points in between. At eight days, the dip on day 5 lands half a cycle away.',
    deeper:
      'A phase is a position within a cycle. Count cycles since day 1 and keep the fractional part. The practice instrument accepts 4.00 ± 0.02 days and centres within 0.011 cycles of zero. Use Shift and an arrow for fine steps.',
    limit:
      'Overlapping dips can hide contradictory readings. Check bright readings and gaps before accepting a candidate.',
  },
  spectrum: {
    section: groups[2],
    title: 'Which marks match?',
    words:
      'air atmosphere water gases vapour molecule spectrum absorption template bands spectrometer noise',
    answer:
      'A spectrum separates light by wavelength. A gas can absorb light in several bands. Compare the pattern of dips with a reference, one band at a time.',
    notice:
      'In the exercise, 3 or more counts as a mark. The water template predicts marks at A and B. Another gas predicts A and C.',
    try: 'Compare the other gas',
    result:
      'Both gases predict A. A reliable measurement of B or C helps tell them apart. Two clear readings can match too.',
    deeper:
      'Each number divides a feature’s depth by the local noise. A mark where the reference is clear, or a clear reading where a mark was expected, is a mismatch. Select Missing for a striped gap.',
    limit:
      'This is a simplified simulation. Real atmospheres need detailed models. Water vapour in air cannot prove a surface ocean.',
  },
  gaps: {
    section: groups[3],
    title: 'What is a missing reading?',
    words: 'no data gap missing coverage stripes error unknown confidence quality',
    answer:
      'A gap is like a missing page. We cannot say what the instrument would have seen. A clear reading is different because the instrument recorded light.',
    notice: 'In this example, a stripe replaces the sample at B. There is no measured depth.',
    try: 'Request another sample',
    result:
      'The practice sample filled the gap. A measured low value can now count as clear. The original gap stays in the earlier record.',
    deeper:
      'Pointing problems and detector faults can make data unreliable. In the Kepler segment we keep the time and quality flag for each rejected sample. We draw no line across the gap.',
    limit: 'A gap cannot rule out a mark. A new observation can still leave a question unanswered.',
  },
  atlas: {
    section: groups[3],
    title: 'What did we really see?',
    words:
      'status source reported calculated estimated simulation reconstruction illustration model uncertainty surface radius size mass evidence atlas',
    answer:
      'A reconstruction shows one possibility. Its mountains, colours and weather are imagined. Hide the picture to see the evidence behind it.',
    notice:
      'The same world has an illustration and a set of readings. Only the readings support a finding.',
    try: 'Hide the imagined surface',
    result:
      'The evidence model retains the sampled bands. New observations can change a claim without erasing the first reading.',
    deeper:
      'Reported values come from a catalogue. Calculated quantities use a formula. Estimates depend on a model. Simulations are teaching examples. The size view locks the scale so twice the radius gives twice the diameter.',
    limit:
      'A minimum mass cannot tell us the actual density. The archive estimates all three destination radii. An imagined ocean would still be unknown.',
  },
} satisfies Record<string, Lesson>
export type Topic = keyof typeof topics
export const topicIds = Object.keys(topics) as Topic[]
