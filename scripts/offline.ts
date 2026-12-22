import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = fileURLToPath(new URL('../dist', import.meta.url))
const root = new URL('../src/offline.worker.js', import.meta.url)
const source = readFileSync(root, 'utf8')
const files = readdirSync(out, { recursive: true, withFileTypes: true })
  .filter((item) => item.isFile() && item.name !== 'offline.js')
  .map((item) => join(item.parentPath, item.name).slice(out.length).replaceAll('\\', '/'))
  .sort()
for (const image of ['earth', 'venus', 'first-light', 'whale', 'harbour', 'return'])
  if (!files.includes('/art/' + image + '.png')) throw new Error('Missing illustration · ' + image)
if (!files.includes('/credits.txt')) throw new Error('Missing asset and data credits')
const entries = files.map((url) => {
  const bytes = readFileSync(join(out, url))
  return { url, integrity: 'sha256-' + createHash('sha256').update(bytes).digest('base64') }
})
const data = JSON.stringify(entries, null, 2)
const id = createHash('sha256').update(source).update(data).digest('hex').slice(0, 16)
writeFileSync(join(out, 'offline.js'), `const buildId='${id}'\nconst files=${data}\n${source}`)
console.log(`Verified ${files.length} local assets · offline cache ${id}`)
