import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apply, noteLimit, start } from '../src/engine/campaign'
import { topicIds, topics } from '../src/data/topics'
test('Notes survive edits without inventing evidence or advancing clocks', () => {
  const original = start('one', 1)
  const r = apply(original, { type: 'annotate', body: '  The blue edge.  ' })
  const note = r.journal!.notes[0]
  assert.equal(note.body, 'The blue edge.')
  for (const invalid of [
    { body: '' },
    { body: 'x'.repeat(noteLimit + 1) },
    { body: 'too soon', observation: 'unknown' },
    { id: 9999, body: 'missing' },
  ]) {
    assert.equal(apply(r, { type: 'annotate', ...invalid }), r)
  }
  const edited = apply(r, { type: 'annotate', id: note.id, body: 'a new reading' })
  assert.equal(edited.journal!.notes[0].year, note.year)
  assert.equal(edited.observations, original.observations)
  assert.equal(edited.year, original.year)
  assert.equal(edited.keepsakes, original.keepsakes)
  assert.deepEqual(apply(edited, { type: 'erase', id: note.id }).journal?.notes, [])
  assert.equal(r.journal!.notes[0].body, 'The blue edge.')
  assert.equal(original.journal, undefined)
})
test('Bookmarks are separate from course pins and the manual contains no unreceived story events', () => {
  let r = start('test', 42)
  for (const topic of topicIds) {
    assert.doesNotMatch(
      JSON.stringify(topics[topic]),
      /timber|pier|2276|daughter|iron rail|harbour/i,
    )
    r = apply(r, { type: 'bookmark', topic })
  }
  assert.deepEqual(r.journal?.bookmarks, topicIds)
  assert.deepEqual(r.pins, [])
  for (const topic of topicIds) r = apply(r, { type: 'bookmark', topic })
  assert.deepEqual(r.journal?.bookmarks, [])
})
