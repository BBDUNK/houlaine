import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { asExploreCollections } from '../../shared/explore-sources.mjs';
import { makeCatalog } from '../src/discovery.js';
import { addPlazaFacets, matchPlaza, plazaTagOptions, readPlazaFilters } from '../src/plazaFacets.js';
import { forReading } from '../src/store.js';
import { parseHash, plazaLink } from '../src/router.js';
import { plazaView } from '../src/views/plazaView.js';

const load = name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const catalog = makeCatalog(load('worldlines').worldlines.map(forReading),[
  ...['answer-collections','zhihu-edition','knowledge-samples','relationship-exploration'].flatMap(name=>load(name).collections),
  ...asExploreCollections(load('explore-archive').groups,{guides:load('archive-reading-guides')}),
]).map(addPlazaFacets);
const ids = (filters) => matchPlaza(catalog,filters).map(item=>item.id);

test('finds vocational school, masters graduation and used phones from real catalog data',()=>{
  const vocational = ids({query:'职高'});
  assert.ok(vocational.includes('vocational-school') && vocational.includes('edition-school-options'));
  assert.deepEqual(ids({query:'中职'}),vocational);
  assert.deepEqual(ids({query:'中专'}),vocational);
  assert.deepEqual(ids({query:'硕士毕业'}),['univ-phd-vs-work','edition-postgrad-next']);
  assert.deepEqual(ids({query:'研究生毕业'}),ids({query:'硕士毕业'}));
  assert.deepEqual(ids({query:'二手iPhone'}),ids({query:'二手手机'}));
  assert.ok(ids({query:'二手手机 换电池'}).includes('sample-battery'));
  const phonePage=plazaView(catalog,{query:'二手iPhone'});
  assert.equal(phonePage.match(/<h3>([^<]*)<\/h3>/u)?.[1],'二手手机买回来后，怎么验机？');
  assert.deepEqual(ids({query:'果农小明'}),['sample-used-phone']);
});

test('filters across fields and preserves multiple selected tags in a shared URL',()=>{
  assert.ok(ids({category:'school',tag:'vocational',reading:'experience'}).includes('vocational-school'));
  assert.deepEqual(ids({category:'university',tag:'masters',reading:'comparison'}),['univ-phd-vs-work']);
  assert.ok(ids({category:'shopping',tag:'usedPhone',reading:'practical'}).includes('sample-used-phone'));
  const filters=readPlazaFilters(parseHash(plazaLink({category:'school',tag:'vocational,boarding,masters',reading:'experience,comparison'})).filters,catalog);
  assert.equal(filters.tag,'vocational,boarding');
  assert.equal(filters.reading,'experience,comparison');
  assert.ok(ids(filters).includes('school-boarding'));
  assert.ok(ids(filters).includes('vocational-school'));
  assert.ok(!ids(filters).includes('univ-phd-vs-work'));
  assert.ok(!Object.hasOwn(plazaTagOptions(catalog,'school'),'usedPhone'));
});

test('shows clear reading labels and removable active filters',()=>{
  const html=plazaView(catalog,{category:'school',tag:'vocational',reading:'experience'});
  assert.match(html,/具体情境/);
  assert.match(html,/阅读形式/);
  for (const name of ['个人经历','多路线对照','实用方法','取消职高']) assert.ok(html.includes(name));
  assert.doesNotMatch(html,/原答对照|亲历故事|路线数|答主性别|更多筛选/);
});

test('the current public collection has subject and reading labels',()=>{
  assert.ok(catalog.every(item=>item.plazaTags.length>0),catalog.filter(item=>!item.plazaTags.length).map(item=>item.id).join(', '));
  assert.ok(catalog.every(item=>item.plazaReading.length>0),catalog.filter(item=>!item.plazaReading.length).map(item=>item.id).join(', '));
});

test('old route count and author gender params do not restrict results',()=>{
  const base=readPlazaFilters(new URLSearchParams({query:'旅行'}),catalog);
  const old=readPlazaFilters(new URLSearchParams({query:'旅行',threads:'single',gender:'woman'}),catalog);
  assert.deepEqual(old,base);
  assert.deepEqual(ids(old),ids(base));
});
