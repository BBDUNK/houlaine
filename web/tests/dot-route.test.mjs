import test from 'node:test';
import assert from 'node:assert/strict';
import { firstGalaxy, starting, transition as t, current, fromHash, normalize, getGalaxy, sortPeople, vote, sourceUrl, toHash } from '../src/dot-route.js';
import { renderDot } from '../src/dot-view.js';

const atHome = () => t(starting(), 'enter');
const answer = (s, name) => t(t(s, 'pick', name), 'reveal');
const toHousing = () => t(answer(atHome(), 'rex'), 'advance', 'housing');
const toCommute = () => t(answer(toHousing(), 'xiafeng'), 'advance', 'commute');

test('the road hides future questions until the reader reveals them', () => {
  const start = starting();
  assert.equal(firstGalaxy, 'shenzhen');
  assert.doesNotMatch(renderDot(start), /惠阳|跨城通勤|推荐与续读|下一幕/);
  assert.doesNotMatch(renderDot(atHome()), /data-action="advance"/);
  const opened = t(atHome(), 'pick', 'rex');
  assert.match(renderDot(opened), /知乎原答/);
  assert.doesNotMatch(renderDot(opened),/AI 分析/);
  assert.doesNotMatch(renderDot(opened), /data-action="advance"/);
  assert.equal(t(opened, 'advance', 'housing'), opened);
  assert.match(renderDot(answer(atHome(), 'rex')), /接下来想看什么/);
  assert.match(renderDot(answer(atHome(), 'rex')), /孩子已在深圳上学，住处却没定/);
});

test('the same journey advances twice and returns to the original answer', () => {
  const end = toCommute();
  assert.deepEqual(end.stops.map(s => s.galaxy), ['shenzhen', 'housing', 'commute']);
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(end))), end);
  const back = t(end, 'back', '0');
  assert.equal(current(back).stop.person, 'rex');
  assert.equal(back.stops.length, 1);
  assert.doesNotMatch(renderDot(t(back, 'pick', 'zmpy')), /data-action="advance"/);
});

test('do not fabricate a next galaxy or accept unrelated saved paths', () => {
  const no = answer(atHome(), 'zmpy');
  assert.match(renderDot(no), /暂时没有能接上的下一站/);
  assert.equal(t(no, 'advance', 'housing'), no);
  assert.deepEqual(normalize({ active: true, stops: [...no.stops, { galaxy: 'commute' }] }), no);
  assert.equal(t(no, 'back', -1), no);
});

test('existing pilot deep links target the original answer in the compact reader', () => {
  assert.equal(current(fromHash('#/network/shenzhen/rex/next')).stop.showNext, true);
  assert.equal(current(fromHash('#/network/commute/luodi')).stop.person, 'luodi');
  assert.equal(fromHash('#/network/shenzhen/no-one'), null);
});

test('sort known vote counts descending and preserve missing as unknown', () => {
  const [a, b] = getGalaxy('shenzhen').galaxy.people;
  assert.equal(vote(a), null);
  assert.deepEqual(sortPeople([a, b], { [b.source]: 0 }), [b, a]);
  assert.deepEqual(sortPeople([a, b], { [a.source]: 12, [b.source]: 85 }), [b, a]);
  assert.deepEqual(sortPeople([a, b], { [a.source]: -1 }), [a, b]);
  assert.doesNotMatch(renderDot(atHome()), /0 赞同/);
  assert.equal(sourceUrl(a.source + '?utm_source=zhihu'), a.source);
  assert.equal(sourceUrl('https://www.zhihu.com.example.com/question/1/answer/2'), '');
  assert.equal(sourceUrl('https://name@www.zhihu.com/question/1/answer/2'), '');
});

test('choice screen is separate and offers either new question or return to the current source galaxy', () => {
 const reading = t(atHome(), 'pick', 'rex');
 const chooser = t(reading, 'reveal');
 assert.equal(toHash(chooser), '#/network/shenzhen/rex/next');
 assert.doesNotMatch(renderDot(chooser), /dot-story|知乎原答/);
 assert.match(renderDot(chooser), /data-value="housing"/);
 assert.match(renderDot(chooser), /data-value="schooling"/);
 assert.match(renderDot(chooser), /data-step-fallback="#\/network\/shenzhen\/rex"/);
 assert.match(renderDot(chooser), /结束探索，生成海报/);
 assert.doesNotMatch(renderDot(chooser), /回「深圳去留」换答主/);
 const school = t(chooser, 'advance', 'schooling');
 assert.equal(toHash(school), '#/network/schooling');
 assert.equal(current(t(chooser, 'alternate')).stop.person, null);
 const homeChoice = answer(toHousing(), 'xiafeng');
 assert.match(renderDot(homeChoice), /data-step-fallback="#\/network\/housing\/xiafeng"/);
 assert.equal(current(t(homeChoice, 'alternate')).stop.galaxy, 'housing');
});
