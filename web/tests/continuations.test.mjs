import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { continuationEntry, continuationProfiles, storyContinuation } from '../src/continuations.js';
import { makeCatalog } from '../src/discovery.js';
import { advance, atChoice, forReading, reading } from '../src/store.js';

const data = name => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));
const catalog = makeCatalog(data('worldlines').worldlines, data('answer-collections').collections);

test('compiled continuation keywords appear in the displayed account and links lead to new sources', () => {
  for (const [key, profile] of Object.entries(continuationProfiles)) {
    const entry = continuationEntry(catalog, key);
    assert.ok(entry, key);
    const text = entry.person.summary ?? entry.person.scenes.map(scene => scene.text).join('\n');
    const source = new URL(entry.person.url ?? entry.person.sourceUrl);
    for (const keyword of profile.keywords) assert.ok(text.includes(keyword), `${key}: ${keyword}`);
    for (const [destination] of profile.next) {
      const target = continuationEntry(catalog, destination);
      assert.ok(target, destination);
      const targetSource = new URL(target.person.url ?? target.person.sourceUrl);
      assert.notEqual(targetSource.pathname, source.pathname, destination);
    }
  }
});

test('recommendations follow the active narrator, prioritize the last state and skip previously read people', () => {
  const pilot = storyContinuation(catalog, 'grad-four-paths', 'canxue-pdd', []);
  assert.deepEqual(pilot.next.map(entry => entry.person.author), ['jazzy', '拓跋阿秀', 'lara']);
  const colleague = storyContinuation(catalog, 'grad-four-paths', 'jiuyao-sz', []);
  assert.deepEqual(colleague.next.map(entry => entry.item.id), ['city-choice']);
  const open = storyContinuation(catalog, 'grad-four-paths', 'canxue-pdd', [
    { href: pilot.next[1].href + '&stage=起点' },
  ]);
  assert.deepEqual(open.next.map(entry => entry.person.author), ['jazzy', 'lara']);
  const afterForeignCompany = storyContinuation(catalog, 'post-cubicle-three', 'axiu-foreign', []);
  const next = storyContinuation(catalog, afterForeignCompany.next[0].item.id, '2083195547431838438', []);
  assert.equal(next.next[0].person.author, 'Sean Ye');
  assert.equal(storyContinuation(catalog, 'grad-four-paths', 'unknown', []), null);
});

test('the whole-story reader can switch to the next narrator from an old first-scene link', () => {
  const question = forReading(data('worldlines').worldlines.find(item => item.id === 'grad-four-paths'));
  const initial = advance(question, atChoice(question.id), 'choose', 'direct-tech');
  const switched = advance(question, initial, 'next-story');
  const { narrator } = reading(question, switched);
  assert.equal(narrator.id, 'jiuyao-sz');
  assert.equal(storyContinuation(catalog, question.id, narrator.id, []).next[0].item.id, 'city-choice');
});
