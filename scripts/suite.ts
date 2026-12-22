// Audition the six in-game arrangements without playing through the campaign.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  constants,
  copyFileSync,
  existsSync,
  mkdtempSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve } from 'node:path'
import { cues, type Cue } from '../src/art/music'

const destination = process.argv[2]
if (
  !destination ||
  extname(destination).toLowerCase() !== '.mp3' ||
  existsSync(destination) ||
  !existsSync(dirname(resolve(destination)))
) {
  throw new Error(
    'Choose a new MP3 filename in an existing folder. Try npm run suite -- ../First-Light.mp3',
  )
}

// The glass instrument leaves long rests. Its higher album level keeps the
// melody audible. These are mix choices for listening outside the game.
const levels: Record<Cue, number> = {
  horizon: 2.35,
  flight: 2.65,
  glass: 4.1,
  letter: 2.4,
  wait: 2.35,
  shore: 2.35,
}
const order = Object.keys(levels) as Cue[]
const overlap = 3200
const temp = mkdtempSync(join(tmpdir(), 'first-light-'))
try {
  for (const tool of ['ffmpeg', 'ffprobe']) execFileSync(tool, ['-version'])
  execFileSync(process.execPath, ['scripts/listen.mjs', temp], { stdio: 'inherit' })

  const inputs: string[] = []
  const filters: string[] = []
  const chapters = [
    ';FFMETADATA1',
    'title=First Light · Six movements',
    'album=The Light We Sent',
    'genre=Game Soundtrack',
  ]
  const starts: number[] = []
  let begin = 0
  for (const [index, id] of order.entries()) {
    const path = join(temp, id + '.wav')
    inputs.push('-i', path)
    // listen.mjs writes a 44-byte PCM header and 16-bit stereo at 44.1 kHz.
    const frames = (statSync(path).size - 44) / 4
    const duration = (frames * 1000) / 44100
    assert(Number.isInteger(frames) && duration > overlap)
    const end = begin + duration - (index < order.length - 1 ? overlap : 0)
    starts.push(Math.round(begin))
    const title = cues[id].name.replace(/[\\;=#\n]/g, '\\$&')
    chapters.push(
      '[CHAPTER]',
      'TIMEBASE=1/1000',
      'START=' + Math.round(begin),
      'END=' + Math.round(end),
      'title=' + title,
    )
    begin = end
    filters.push(`[${index}:a]volume=${levels[id]}[v${index}]`)
  }
  let previous = 'v0'
  for (let i = 1; i < order.length; i++) {
    filters.push(`[${previous}][v${i}]acrossfade=d=${overlap / 1000}[mix${i}]`)
    previous = 'mix' + i
  }

  const album = join(temp, 'suite.mp3')
  const tags = join(temp, 'movements.txt')
  writeFileSync(tags, chapters.join('\n') + '\n')
  const metadata = String(order.length + 1)
  execFileSync('ffmpeg', [
    '-nostdin',
    '-loglevel',
    'error',
    ...inputs,
    '-i',
    'docs/screenshots/revision/score.jpg',
    '-f',
    'ffmetadata',
    '-i',
    tags,
    '-filter_complex',
    filters.join(';'),
    '-map',
    '[' + previous + ']',
    '-map',
    order.length + ':v:0',
    '-map_metadata',
    metadata,
    '-map_chapters',
    metadata,
    '-id3v2_version',
    '3',
    '-c:a',
    'libmp3lame',
    '-b:a',
    '192k',
    '-c:v',
    'copy',
    '-disposition:v',
    'attached_pic',
    '-metadata:s:v',
    'title=Lumen above the dawn',
    '-metadata:s:v',
    'comment=Cover (front)',
    album,
  ])
  const result = JSON.parse(
    execFileSync(
      'ffprobe',
      ['-v', 'error', '-print_format', 'json', '-show_chapters', '-show_streams', album],
      { encoding: 'utf8' },
    ),
  )
  assert(result.streams.some((s: { channels: number }) => s.channels === 2))
  assert(
    result.streams.some(
      (s: { disposition: { attached_pic: number } }) => s.disposition.attached_pic,
    ),
  )
  assert.equal(result.chapters.length, order.length)
  for (const [i, cue] of order.entries()) {
    const chapter = result.chapters[i]
    assert.equal(chapter.tags.title, cues[cue].name)
    assert.equal(Math.round(Number(chapter.start_time) * 1000), starts[i])
  }
  copyFileSync(album, destination, constants.COPYFILE_EXCL)
  console.log(`${destination} · ${order.length} movements · ${(begin / 1000).toFixed(2)} seconds`)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
