import { writeFileSync } from 'node:fs'
import { start, apply, type Action } from '../src/engine/campaign'
import { verifyCampaign } from '../src/engine/backup'

// Author an entirely synthetic checkpoint for the reference walkthrough. No player data.
const actions: Action[] = [
  { type: 'open' },
  { type: 'remember', memory: 'sound' },
  { type: 'adjust', dial: { period: 4, marked: [1, 5, 9] } },
  { type: 'calibrate', result: 'candidate' },
  {
    type: 'compare',
    comparison: { marks: { 0: 'match', 1: 'mismatch', 2: 'match' }, selected: 2 },
  },
  { type: 'record', finding: 'shared' },
  { type: 'decide', wait: true },
  {
    type: 'compare',
    comparison: { marks: { 0: 'mismatch', 1: 'mismatch', 2: 'match' }, selected: 2 },
  },
  { type: 'record', finding: 'faded' },
  { type: 'send' },
]
const run = verifyCampaign(actions.reduce(apply, start('meridian-example', 12, true)))
if (run.stage !== 'transit' || run.report?.reaches !== 2280) throw new Error('Unexpected sample')
writeFileSync(
  new URL('../docs/examples/meridian.json', import.meta.url),
  JSON.stringify(run, null, 2) + '\n',
)
