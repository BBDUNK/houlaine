import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {asExploreCollections,normalizeExploreRows,sourceFamily} from '../../shared/explore-sources.mjs';
import {makeCatalog} from '../src/discovery.js';
import {forReading} from '../src/store.js';
import {makeExploreSeed,nextExplore,exploreIndex,activeVisit,readExploreSession,keepExploreSession} from '../src/explore.js';
import {answersView} from '../src/views/discoveryCards.js';
import {parseHash} from '../src/router.js';

const load=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const fixed=load('explore-archive');
const base=makeCatalog(load('worldlines').worldlines.map(forReading),[...load('answer-collections').collections,...load('knowledge-samples').collections,...load('zhihu-edition').collections]);
const all=makeCatalog(load('worldlines').worldlines.map(forReading),[...load('answer-collections').collections,...load('knowledge-samples').collections,...load('zhihu-edition').collections,...asExploreCollections(fixed.groups)]);
const byId=new Map(all.map(x=>[x.id,x]));
const first=item=>(item.branches[0]?.answers??item.branches[0]?.narrators)[0];
test('archive is additive, has canonical official sources and keeps at most 20 quote characters',()=>{
 const original=new Set(exploreIndex(base).flatMap(x=>x.sources));
 const additions=asExploreCollections(fixed.groups);
 assert.equal(additions.length, fixed.groups.length);
 assert.ok(additions.length>=65);
 assert.ok(new Set(additions.map(x=>x.category)).size>=10);
 assert.equal(new Set(additions.map(x=>x.sourceUrl)).size,additions.length);
 for(const row of additions){
  assert.ok(!original.has(row.sourceUrl));
  for(const answer of row.branches[0].answers){
   assert.equal(sourceFamily(answer.url),row.sourceUrl);
   assert.ok(Array.from(answer.excerpt??'').length<=20);
  }
 }
});
test('every archive or original reader has multiple fresh options in the first twelve steps without an API',()=>{
 const mins=[];
 for(const origin of all){
  const visited=[],sources=new Set();let item=origin;
  for(let hops=0;hops<12;hops++){
   const choices=nextExplore(makeExploreSeed(item,first(item)),all,visited);
   assert.ok(choices.length>=2,item.id);
   assert.ok(choices.every(c=>c.id!==item.id&&!visited.some(v=>v.id===c.id)&&c.label&&c.sourceUrl));
   const choice=choices.find(c=>!sources.has(c.sourceUrl));
   assert.ok(choice,item.id);
   sources.add(choice.sourceUrl);
   visited.push({id:item.id});
   item=byId.get(choice.id);
  }
  mins.push(sources.size);
 }
 assert.equal(Math.min(...mins),12);
});
test('phone and career journeys branch differently; past cursor excludes only its prefix',()=>{
 const a=byId.get('sample-used-phone'), b=byId.get('grad-four-paths');
 const phone=nextExplore(makeExploreSeed(a,first(a)),all);
 const career=nextExplore(makeExploreSeed(b,first(b)),all);
 assert.notDeepEqual(phone.map(x=>x.id),career.map(x=>x.id));
 const stops=[{id:a.id,href:'#/answers/sample-used-phone/discussion'},{id:b.id,href:'#/w/grad-four-paths'}];
 assert.deepEqual(activeVisit({stops,trailCursor:stops[0].href}).map(x=>x.id),[a.id]);
 assert.equal(parseHash('#/explore/pilot/shenzhen/rex').page,'pilot-explore');
});
test('retrieved material stays an excerpt, opens a recursive reader, and is scoped to current session',()=>{
 const rows=normalizeExploreRows([{Url:'https://www.zhihu.com/question/400/answer/401?utm=abc',Title:'照片备份从哪里开始？',AuthorName:'测试作者',ContentText:'这是一段用于测试长回答不可被完整保留的中文句子而不是实际内容'},
  {Url:'https://www.zhihu.com.example/question/500/answer/8',Title:'外站'}]);
 const data={};const store={getItem:k=>data[k],setItem:(k,v)=>data[k]=v};
 const [item]=makeCatalog([],keepExploreSession(rows,store));
 assert.equal(rows.length,1);
 assert.equal(readExploreSession(store).length,1);
 assert.ok(!JSON.stringify(data).includes('而不是实际内容'));
 const page=answersView(item,'discussion','401',null,{catalog:all});
 assert.match(page,/知乎检索来源/);
 assert.match(page,/href="https:\/\/www.zhihu.com\/question\/400\/answer\/401"/);
 assert.match(page,/前往下一个问题/);
});
