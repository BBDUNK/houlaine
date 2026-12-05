import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildMaps,
  concernGroups,
  connections,
  entries,
  legacyLink,
  makeMap,
  mapLink,
  searchIndex,
  selectNode,
} from '../src/network.js';
const read = (file) => JSON.parse(readFileSync(new URL('../public/data/' + file + '.json', import.meta.url)));
const maps = buildMaps(read('worldlines').worldlines, read('answer-collections').collections);
const nodes = entries(maps);
const params = (href) => new URLSearchParams(href.split('?')[1]);
test('every curated answer and moment round-trips to its text and source', () => {
  for (const n of nodes) {
    const picked = selectNode(n.map, params(n.href));
    assert.equal(picked.person, n.person);
    assert.equal(picked.moment, n.moment);
    assert.ok(n.person.name && n.moment.url.startsWith('https://'));
    if (n.map.mode === 'answers') assert.equal(n.moment.quote, '');
  }
});
test('every concern edge lands on a passage containing its cited term', () => {
  for (const map of maps)
    for (const g of concernGroups(map))
      for (const hit of g.hits) {
        const { moment } = selectNode(map, params(mapLink(map, hit.branch, hit.person, hit.index)));
        assert.ok((hit.quoted ? moment.quote : moment.text).includes(hit.term));
      }
});
test('cross-question links cite recognizable relationships and omit duplicate sources', () => {
  const map = maps.find((m) => m.id === 'grad-four-paths');
  const n = nodes.find((n) => n.map === map && n.person.id === 'canxue-pdd');
  const hits = connections(nodes, n);
  assert.equal(hits[0].reason, '同一原文，另一个收录问题');
  assert.notEqual(hits[0].node.map.id, map.id);
  assert.equal(hits[0].node.moment.url.split('?')[0], n.moment.url.split('?')[0]);
  for (const node of nodes) {
    const matches = connections(nodes, node);
    assert.equal(new Set(matches.map((h) => h.node.moment.url.split('?')[0])).size, matches.length);
  }
});
test('search finds an author, passage, or concern and honors category filters', () => {
  assert.equal(searchIndex(maps, nodes, 'Rex')[0].person.name, 'Rex');
  assert.equal(searchIndex(maps, nodes, '回来半年就后悔了')[0].moment.label, '回乡半年');
  const hits = searchIndex(maps, nodes, '想了解房贷情况', 'city');
  assert.ok(hits.length && hits.every((h) => h.map.category === 'city' && h.snippet.includes('房贷')));
  assert.deepEqual(searchIndex(maps, nodes, '火星种菠萝'), []);
});
test('legacy author and phase links and malformed selections remain readable', () => {
  const map = maps.find((m) => m.id === 'city-choice');
  const p = new URLSearchParams({ person: 'zmpy', stage: '后来' });
  assert.equal(selectNode(map, params(legacyLink('w', map, 'back-home', p))).moment.label, '回乡半年');
  assert.equal(selectNode(map, new URLSearchParams({ answer: 'missing', step: '-5' })).index, 0);
});
test('single-branch search candidates retain their source and their qualification', () => {
  const raw = read('worldlines').worldlines[0];
  const m = makeMap({ ...raw, mode: 'search', incomplete: true, branches: raw.branches.slice(0, 1) });
  assert.equal(m.mode, 'search');
  assert.ok(m.incomplete);
  assert.equal(m.branches.length, 1);
  assert.ok(entries([m]).length);
});
