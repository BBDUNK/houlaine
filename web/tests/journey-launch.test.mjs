import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flightSteps, optionsForStep, contextMatch, selectedGear } from '../src/flight.js';
import { rankFeatured } from '../src/plazaRank.js';
import { hotTopicsView } from '../src/views/plazaView.js';
import { pickRandomGalaxy } from '../src/views/randomView.js';
import { parseHash } from '../src/router.js';
import { homeLead, homeFocus } from '../src/brand.js';

test('only the last four headline characters are assigned highlight text',()=>{
 assert.equal(homeLead,'有答案，就会有');
 assert.equal(homeFocus,'新的问题');
});
test('age, hat and crossroads all influence relevance; age prioritizes without excluding',()=>{
 assert.deepEqual(flightSteps.map(x=>x.id),['age','childhood','fork']);
 assert.equal(flightSteps[0].options.length,3);
 assert.equal(selectedGear({age:'25-plus'}).length,2);
 const young=optionsForStep(flightSteps[2],{age:'under-18'});
 const older=optionsForStep(flightSteps[2],{age:'25-plus'});
 assert.equal(young[0].id,'education');
 assert.equal(older[0].id,'career-change');
 assert.equal(young.length,older.length);
 assert.deepEqual(contextMatch({topics:['rural','major','work']},{age:'under-18',childhood:'rural',fork:'first-job'}),
  {age:true,origin:true,fork:true,score:15});
});
test('ranking can use all three inputs independently of the known-votes sort',()=>{
 const source='https://www.zhihu.com/question/1978781831131338077/answer/1987575112682206027';
 const items=[{id:'work',topics:['career-change','city'],branches:[{narrators:[{sourceUrl:source}]}]},
  {id:'study',topics:['education','rural','major'],branches:[{narrators:[{sourceUrl:'https://www.zhihu.com/question/2/answer/3'}]}]}];
 const selections={age:'under-18',childhood:'rural',fork:'education'};
 assert.equal(rankFeatured(items,{selections})[0].item.id,'study');
 assert.equal(rankFeatured(items,{selections,sort:'votes'})[0].item.id,'work');
 assert.equal(rankFeatured(items,{sort:'votes'})[1].knownVotes,0);
});
test('hot board distinguishes fresh results from snapshots and sanitizes external links',()=>{
 const data={asOf:'2026-12-05T19:00:00Z',items:[{sourceUrl:'https://www.zhihu.com/question/12?foo=bar',title:'<b>热榜题</b>'},{sourceUrl:'https://other.example/question/12',title:'伪装热榜'}]};
 const page=hotTopicsView(data);
 assert.match(page,/最近一次知乎热榜/);
 assert.match(page,/https:\/\/www.zhihu.com\/question\/12"/);
 assert.match(page,/&lt;b&gt;热榜题/);
 assert.doesNotMatch(page,/伪装热榜/);
 assert.match(hotTopicsView({...data,live:true}),/知乎实时热榜/);
});
test('random launch picks a different reachable galaxy if another exists',()=>{
 const catalog=[{id:'x',format:'story',branches:[{}]},{id:'y',format:'answers',branches:[{}]},{id:'invalid',format:'story',branches:[]}];
 const first=pickRandomGalaxy(catalog,null,()=>0);
 assert.equal(first.href,'#/network/shenzhen');
 const next=pickRandomGalaxy(catalog,first.id,()=>0);
 assert.equal(next.href,'#/w/x');
 assert.equal(pickRandomGalaxy(catalog,next.id,()=>.99).href,'#/answers/y');
 assert.equal(parseHash('#/random').page,'random');
});
