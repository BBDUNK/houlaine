import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { alternativeForGap, compareJourneys, nextNarratorPair } from '../src/comparison.js';
import { answersLink, parseHash, plazaLink, shareBlindLink, theaterLink } from '../src/router.js';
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

test('choosing a different narrator keeps their gaps and finds an alternative narrator who covered it', () => {
  const item = question('study-domestic-vs-abroad');
  const { lanes, stages } = compareJourneys(item, selections({ 'study-domestic': 'chem-grad', 'study-abroad': 'malaya-media' }));
  assert.equal(lanes[0].narrator.id, 'chem-grad');
  assert.equal(lanes[1].narrator.id, 'malaya-media');
  const turning = stages.find(stage => stage.label === '遇到转折时');
  assert.equal(turning.scenes[1], undefined);
  const alt = alternativeForGap(lanes[1].route, lanes[1].narrator, turning, lanes[1].outcome);
  assert.ok(alt && alt.id !== 'malaya-media');
  assert.equal(stages.at(-1).scenes[0], undefined);
  assert.equal(stages.at(-1).scenes[1].stage, '后来');
});

test('nextNarratorPair cycles to fresh narrators without leaking blind-pick params', () => {
  const item = question('study-domestic-vs-abroad');
  const initial = selections({ pick: '1' });
  const before = compareJourneys(item, initial).lanes.map(l => l.narrator.id);
  const next = nextNarratorPair(item, initial);
  assert.ok(next);
  assert.equal(next.get('pick'), null);
  const after = compareJourneys(item, next).lanes.map(l => l.narrator.id);
  assert.notDeepEqual(after, before);
});

test('a branch outcome stays with the outcome even if the other branch uses its label mid-story', () => {
  const { stages } = compareJourneys(question('college-major'), selections());
  assert.equal(stages[1].scenes[0], undefined);
  assert.equal(stages[1].scenes[1].stage, '后来');
  assert.deepEqual(stages.at(-1).scenes.map(scene => scene.stage), ['后来', '再后来']);
});

test('theater routes restore narrators, support blind-pick sharing, and accept legacy links', () => {
  const item = question('study-domestic-vs-abroad');
  const parsed = parseHash(theaterLink(item, { 'study-domestic': 'chem-grad', 'study-abroad': 'missing' }));
  assert.equal(parsed.page, 'theater');
  assert.equal(parsed.id, item.id);
  assert.equal(parsed.legacy, false);
  assert.deepEqual(compareJourneys(item, parsed.params).lanes.map(lane => lane.narrator.id), ['chem-grad', 'sydney-seven-years']);

  const blind = parseHash(shareBlindLink(item.id));
  assert.equal(blind.page, 'theater');
  assert.equal(blind.params.get('pick'), '1');

  const legacy = parseHash('#/compare/' + item.id);
  assert.equal(legacy.page, 'theater');
  assert.equal(legacy.legacy, true);

  assert.deepEqual(parseHash('#/w/%'), { page: 'missing' });
});

test('plaza filters and answer collections round-trip cleanly', () => {
  const filters = { stage: 'career', q: '大厂' };
  const route = parseHash(plazaLink(filters));
  assert.equal(route.page, 'plaza');
  assert.deepEqual(Object.fromEntries(route.filters), filters);
  assert.equal(plazaLink({ stage: 'all', q: '' }), '#/');
  assert.equal(parseHash('#/setup').page, 'plaza');

  const ans = parseHash(answersLink('career-civil-service'));
  assert.equal(ans.page, 'answers');
  assert.equal(ans.id, 'career-civil-service');
});
