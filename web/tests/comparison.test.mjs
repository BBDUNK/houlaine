import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { alternativeForGap, compareJourneys } from '../src/comparison.js';
import { comparisonLink, parseHash, plazaLink } from '../src/router.js';
import { advance, atChoice, forReading, reading } from '../src/store.js';
import { makeCatalog, relatedTopics } from '../src/discovery.js';
import { flightSteps, randomFlightSelections } from '../src/flight.js';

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

test('default comparisons support 2, 3, and 4 parallel worldlines and favor authors who describe the outcome', () => {
  assert.ok(questions.length >= 13);
  assert.ok(questions.some(q => q.routes.length === 3));
  assert.ok(questions.some(q => q.routes.length === 4));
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

test('multi-thread _lanes narrows 4-thread worldline cleanly and 2-step Kanshan setup works', () => {
  const quad = question('grad-four-paths');
  const { lanes, allLanes } = compareJourneys(quad, selections({ _lanes: 'direct-tech,civil-entry' }));
  assert.equal(allLanes.length, 4);
  assert.equal(lanes.length, 2);
  const duplicate = selections({ _lanes: 'direct-tech,direct-tech,missing' });
  assert.equal(compareJourneys(quad, duplicate).lanes.length, 4);
  assert.deepEqual(lanes.map(l => l.route.id), ['direct-tech', 'civil-entry']);
  assert.equal(flightSteps.length, 2);
  const rand = randomFlightSelections();
  assert.deepEqual(Object.keys(rand), ['childhood', 'fork']);
  const item = question('study-domestic-vs-abroad');
  const { lanes: dualLanes, stages } = compareJourneys(item, selections({ 'study-domestic': 'chem-grad', 'study-abroad': 'malaya-media' }));
  const turning = stages.find(s => s.label === '遇到转折时');
  const alt = alternativeForGap(dualLanes[1].route, dualLanes[1].narrator, turning, dualLanes[1].outcome);
  assert.ok(alt && alt.id !== 'malaya-media');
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

test('plaza filters round-trip and the home route opens the story collection', () => {
  const filters = { query: '带娃 & 工作', format: 'answers', category: 'relationships', gender: 'woman' };
  const route = parseHash(plazaLink(filters));
  assert.equal(route.page, 'plaza');
  assert.deepEqual(Object.fromEntries(route.filters), filters);
  assert.equal(plazaLink({ query: '', category: '' }), '#/plaza');
  assert.deepEqual(parseHash('#/setup'), { page: 'setup' });
  for (const home of ['', '#', '#/']) assert.deepEqual(parseHash(home), { page: 'home' });
});

test('offline questions lead to relevant catalog topics and leave unrelated searches empty', () => {
  const { collections } = JSON.parse(readFileSync(new URL('../public/data/answer-collections.json', import.meta.url)));
  const catalog = makeCatalog(questions, collections);
  assert.equal(relatedTopics(catalog, '30岁了，要不要裸辞转行？')[0].id, 'pivot-vs-stay-deep');
  assert.equal(relatedTopics(catalog, '留在深圳，还是回老家工作？')[0].id, 'city-choice');
  assert.deepEqual(relatedTopics(catalog, '火星种菠萝'), []);
  assert.deepEqual(relatedTopics(catalog, '还是？'), []);
});
