import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { alternativeForGap, compareJourneys, nextNarratorPair } from '../src/comparison.js';
import { answersLink, parseHash, plazaLink, shareBlindLink, theaterLink } from '../src/router.js';
import { forReading } from '../src/store.js';
import { describeKanshan, normalizeKanshan, randomKanshan, theaterCompanionNote } from '../src/domain/kanshan.js';

const questions = JSON.parse(readFileSync(new URL('../public/data/worldlines.json', import.meta.url))).worldlines.map(forReading);
const question = id => questions.find(item => item.id === id);
const selections = choices => new URLSearchParams(choices);

test('default comparisons support 2, 3, and 4 parallel worldlines and favor authors with outcomes', () => {
  assert.ok(questions.length >= 13);
  assert.ok(questions.some(q => q.routes.length === 3), 'should include 3-thread worldlines');
  assert.ok(questions.some(q => q.routes.length === 4), 'should include 4-thread worldline');
  for (const item of questions) {
    const { lanes, stages } = compareJourneys(item, selections());
    assert.equal(lanes.length, item.routes.length, item.id);
    assert.equal(stages.at(-1).label, '后来怎样');
    assert.ok(stages.at(-1).scenes.every(Boolean), item.id);
    for (const [index, { narrator }] of lanes.entries()) {
      const displayed = stages.map(stage => stage.scenes[index]).filter(Boolean);
      assert.deepEqual(displayed, narrator.scenes, item.id);
    }
  }
});

test('multi-thread _lanes parameter narrows a 4-thread worldline to selected tracks cleanly', () => {
  const quad = question('grad-four-paths');
  const { lanes, allLanes } = compareJourneys(quad, selections({ _lanes: 'direct-tech,civil-entry' }));
  assert.equal(allLanes.length, 4);
  assert.equal(lanes.length, 2);
  assert.deepEqual(lanes.map(l => l.route.id), ['direct-tech', 'civil-entry']);
  assert.deepEqual(lanes.map(l => l.tone), ['a', 'd']);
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

test('nextNarratorPair cycles narrators across multi-thread tracks without leaking pick params', () => {
  const item = question('grad-four-paths');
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

test('plaza filters, kanshan studio route, and answer collections round-trip cleanly', () => {
  const filters = { stage: 'career', threads: 'multi', q: '外企' };
  const route = parseHash(plazaLink(filters));
  assert.equal(route.page, 'plaza');
  assert.deepEqual(Object.fromEntries(route.filters), filters);
  assert.equal(plazaLink({ stage: 'all', threads: 'all', q: '' }), '#/');
  assert.equal(parseHash('#/kanshan').page, 'kanshan');
  assert.equal(parseHash('#/setup').page, 'kanshan');

  const ans = parseHash(answersLink('univ-phd-vs-work'));
  assert.equal(ans.page, 'answers');
  assert.equal(ans.id, 'univ-phd-vs-work');
});

test('5-slot Liu Kanshan profile normalizes safely and generates persona-aware companion notes', () => {
  const safe = normalizeKanshan({ zone: 'invalid', hat: 'grad', accessory: 'glasses', gear: 'coffee', persona: 'data' });
  assert.equal(safe.zone, 'all');
  assert.equal(safe.hat, 'grad');
  assert.match(describeKanshan(safe), /学士帽/);
  const rand = randomKanshan();
  assert.notEqual(rand.hat, 'none');
  const q = question('city-three-tiers');
  const note = theaterCompanionNote(safe, q, q.routes[0], true);
  assert.match(note, /留在一线扎根/);
});
