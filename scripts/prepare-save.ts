// Produce a separate, locally verified copy before explicit import. Never contact a service.
import { readFile, writeFile } from 'node:fs/promises'
import { readBackup, verifyCampaign } from '../src/engine/backup'

const [input, output] = process.argv.slice(2)
if (!input || !output) throw new Error('Provide an original journey and a fresh output filename.')
const copy = readBackup(await readFile(input, 'utf8'))
delete copy.journal
const checked = verifyCampaign(copy)
await writeFile(output, JSON.stringify(checked, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
console.log(
  'Saved a separate journey without the notebook or guide bookmarks. Nothing was uploaded.',
)
