import { resolve } from 'node:path'

// Keep the regular server, update servers and sample save on the same build.
// FIRST_LIGHT_KIT names an already extracted, trusted First-Light directory.
export const kit = process.env.FIRST_LIGHT_KIT
export const gameDir = kit ? resolve(kit, 'game') : resolve('dist')
export const sampleSave = kit
  ? resolve(kit, 'meridian.json')
  : resolve('docs/examples/meridian.json')
