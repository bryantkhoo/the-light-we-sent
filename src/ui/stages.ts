import type { Campaign } from '../engine/campaign'

// The same place names appear in the save list and the screen reader landmark.
export const stageNames: Record<Campaign['stage'], string> = {
  wake: 'Mission Control',
  home: 'The blue edge',
  earth: 'Earth’s atmosphere',
  venus: 'The clouds of Venus',
  calibrate: 'Comparing Earth and Venus',
  unlock: 'A last message before departure',
  map: 'Choosing a star',
  cruise: 'Crossing between stars',
  arrival: 'Arrival',
  letter: 'Amara’s drawing',
  curve: 'Finding a repeating dip',
  kepler: 'Measuring the Kepler dips',
  discovery: 'A portrait of the planet',
  orbit: 'In orbit',
  spectrum: 'Reading the starlight',
  decide: 'Write now or wait',
  review: 'A second observation',
  compose: 'Letter to Amara',
  transit: 'Letter on its way',
  coda: 'Amara’s reply',
  atlas: 'Back at the shore',
}
