import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compareJourneys } from '../src/comparison.js';
import { comparisonLink, parseHash, plazaLink } from '../src/router.js';
import { forReading } from '../src/store.js';

const questions = JSON.parse(readFileSync(new URL('../public/data/worldlines.json', import.meta.url))).worldlines.map(forReading);
const question = id => questions.find(item => item.id === id);
const selections = choices => new URLSearchParams(choices);

test('default comparisons favor authors who describe the outcome', () => {
  for (const item of questions) {
    const { lanes, stages } = compareJourneys(item, selections());
    assert.equal(lanes.length, 2, item.id);
    assert.equal(stages.at(-1).label, '后来怎样');
    assert.ok(stages.at(-1).scenes.every(Boolean), item.id);
    for (const [index, { narrator }] of lanes.entries()) {
      const displayed = stages.map(stage => stage.scenes[index]).filter(Boolean);
      assert.deepEqual(displayed, narrator.scenes, item.id);
    }
  }
});

test('choosing a different narrator keeps their gaps on that same life story', () => {
  const item = question('study-domestic-vs-abroad');
  const { lanes, stages } = compareJourneys(item, selections({ 'study-domestic': 'chem-grad', 'study-abroad': 'malaya-media' }));
  assert.equal(lanes[0].narrator.id, 'chem-grad');
  assert.equal(lanes[1].narrator.id, 'malaya-media');
  assert.equal(stages.find(stage => stage.label === '遇到转折时').scenes[1], undefined);
  assert.equal(stages.at(-1).scenes[0], undefined);
  assert.equal(stages.at(-1).scenes[1].stage, '后来');
});

test('a branch outcome stays with the outcome even if the other branch uses its label mid-story', () => {
  const { stages } = compareJourneys(question('college-major'), selections());
  assert.equal(stages[1].scenes[0], undefined);
  assert.equal(stages[1].scenes[1].stage, '后来');
  assert.deepEqual(stages.at(-1).scenes.map(scene => scene.stage), ['后来', '再后来']);
});

test('a shared comparison restores each author and tolerates unknown values', () => {
  const item = question('study-domestic-vs-abroad');
  const parsed = parseHash(comparisonLink(item, { 'study-domestic': 'chem-grad', 'study-abroad': 'missing', _stage: '3' }));
  assert.equal(parsed.page, 'compare');
  assert.equal(parsed.id, item.id);
  assert.equal(parsed.people.get('_stage'), '3');
  assert.deepEqual(compareJourneys(item, parsed.people).lanes.map(lane => lane.narrator.id), ['chem-grad', 'sydney-seven-years']);
  assert.deepEqual(parseHash('#/compare/%'), { page: 'missing' });
});

test('plaza filters round-trip as a shareable location and setup has its own route', () => {
  const filters = { query: '带娃 & 工作', format: 'answers', category: 'relationships', gender: 'woman' };
  const route = parseHash(plazaLink(filters));
  assert.equal(route.page, 'plaza');
  assert.deepEqual(Object.fromEntries(route.filters), filters);
  assert.equal(plazaLink({ query: '', category: '' }), '#/plaza');
  assert.deepEqual(parseHash('#/setup'), { page: 'setup' });
});
