import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compareJourneys } from '../src/comparison.js';
import { comparisonLink, parseHash, plazaLink } from '../src/router.js';
import { advance, atChoice, forReading, reading } from '../src/store.js';

const questions = JSON.parse(readFileSync(new URL('../public/data/worldlines.json', import.meta.url))).worldlines.map(forReading);
const question = id => questions.find(item => item.id === id);
const selections = choices => new URLSearchParams(choices);

test('crossing from any scene starts the other route at its first scene', () => {
  const item = question('city-choice');
  for (const [from, to] of [item.routes, [...item.routes].reverse()]) {
    const start = advance(item, atChoice(item.id), 'choose', from.id);
    for (const [narratorIndex, narrator] of from.narrators.entries()) {
      for (const sceneIndex of narrator.scenes.keys()) {
        const origin = { ...start, narratorIndex, sceneIndex };
        const destination = advance(item, origin, 'cross', to.id);
        assert.equal(destination.routeId, to.id);
        assert.equal(reading(item, destination).scene, to.narrators[0].scenes[0]);
      }
    }
  }
});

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

test('plaza filters round-trip and the home route opens setup directly', () => {
  const filters = { query: '带娃 & 工作', format: 'answers', category: 'relationships', gender: 'woman' };
  const route = parseHash(plazaLink(filters));
  assert.equal(route.page, 'plaza');
  assert.deepEqual(Object.fromEntries(route.filters), filters);
  assert.equal(plazaLink({ query: '', category: '' }), '#/plaza');
  assert.deepEqual(parseHash('#/setup'), { page: 'setup' });
  for (const home of ['', '#', '#/']) assert.deepEqual(parseHash(home), { page: 'setup', entry: true });
});
