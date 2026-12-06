import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {homeDestinations,homeExploration} from '../src/homeExploration.js';
import {makeCatalog} from '../src/discovery.js';
import {parseHash} from '../src/router.js';
import {sourceRef} from '../../shared/ask-schema.mjs';
const load=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url),'utf8'));
const catalog=makeCatalog(load('worldlines').worldlines,load('knowledge-samples').collections);

test('the four homepage entry points all go to existing source-backed routes',()=>{
 const rows=homeDestinations(catalog);
 assert.deepEqual(rows.map(r=>r.label),['人生选择','科技探索','消费与生活','情感关系']);
 for(const row of rows){
  const route=parseHash(row.href);
  assert.equal(route.id,row.id);
  const branch=catalog.find(x=>x.id===row.id).branches.find(x=>x.id===route.branch);
  assert.ok((branch.answers??branch.narrators).some(person=>sourceRef(person.url??person.sourceUrl)?.id));
 }
});

test('the example follows actual offered hops, opens a real answer, and never fills missing edges',()=>{
 const sample=homeExploration(catalog);
 const entry=parseHash(sample.entry);
 assert.equal(entry.id,'sample-used-phone');
 assert.equal(entry.person,'2061399008833188688');
 assert.deepEqual(sample.trail.map(x=>x.id),['sample-used-phone','sample-battery','sample-phone-transfer']);
 assert.match(sample.trail[1].reason,/电池/);
 assert.match(sample.trail[2].reason,/迁移/);
 assert.equal(sample.atlas.galaxies,3);
 assert.equal(sample.atlas.planets,3);
 assert.equal(sample.atlas.lightYears,108);
 assert.equal(homeExploration(catalog.filter(x=>x.id!=='sample-used-phone')),null);
 assert.equal(homeExploration(catalog.filter(x=>x.id!=='sample-battery')).trail.length,1);
});
