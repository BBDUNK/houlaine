import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canonicalPublicHash,entryHash,migratePublicTrail} from '../src/publicRoutes.js';
import {makeCatalog} from '../src/discovery.js';
import {parseHash} from '../src/router.js';
import {branchLink,comparisonLink,readingLink} from '../src/router.js';
import {galaxyPlanets} from '../src/galaxy.js';
import {asExploreCollections} from '../../shared/explore-sources.mjs';
import {hotGroups} from '../src/zhihuEditions.js';
import {networkContext,networkGalaxyIds} from '../src/network.js';
import {forReading} from '../src/store.js';
import {auditView} from '../src/views/auditView.js';
import {randomView} from '../src/views/randomView.js';

const get=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const catalog=makeCatalog(get('worldlines').worldlines.map(forReading),[
 ...get('answer-collections').collections,...get('knowledge-samples').collections,
 ...get('zhihu-edition').collections,...get('relationship-exploration').collections,
 ...asExploreCollections(get('explore-archive').groups,{guides:get('archive-reading-guides')}),
 ...hotGroups(get('hot-snapshot'),get('zhihu-edition').hotAnswers)
]);
const resolve=hash=>canonicalPublicHash(hash,catalog);
const story=catalog.find(q=>q.id==='study-domestic-vs-abroad');
const storyBranch=story.branches[0], reader=storyBranch.narrators[0];

test('static compatibility routes use the right public shell and retain recognized follow-up context',()=>{
 assert.equal(entryHash(''),'#/');
 assert.equal(entryHash('#/dot?legacy=1'),'#/');
 assert.equal(entryHash('#/dot/'),'#/');
 assert.equal(entryHash('#/custom'),'#/ask');
 assert.equal(entryHash('#/custom?topic=&debug=1'),'#/ask');
 assert.equal(entryHash('#/custom?topic=sample-used-phone&branch=discussion'),'#/ask?topic=sample-used-phone&branch=discussion');
 assert.equal(entryHash('#/journey/recommendations'),'#/journey');
 assert.equal(entryHash('#/network/shenzhen/rex/next/'),'#/network/shenzhen/rex/next');
 assert.equal(entryHash('#/network/shenzhen/unknown'),'#/network/shenzhen');
});
test('old comparison links open the current question or preserve the selected author and phase',()=>{
 assert.equal(resolve('#/compare/'+story.id),'#/w/'+story.id);
 const legacy=comparisonLink(story,{_route:storyBranch.id,[storyBranch.id]:reader.id,_stage:'0'});
 const target=resolve(legacy), route=parseHash(target);
 assert.equal(route.page,'question');
 assert.equal(route.id,story.id);
 assert.equal(route.branch,storyBranch.id);
 assert.equal(route.person,reader.id);
 assert.equal(route.stage,reader.scenes[0].stage);
 assert.equal(resolve(target),target);
 assert.equal(resolve('#/compare/%'),'#/plaza');
});
test('old orbit links recover story and collection readers and tolerate invalid parameters',()=>{
 const source='#/orbit/'+story.id+'/'+storyBranch.id+'?person='+reader.id;
 assert.equal(resolve(source),'#/w/'+story.id+'/'+storyBranch.id+'?person='+reader.id);
 assert.equal(resolve('#/orbit/sample-used-phone/discussion?person=2061399008833188688&gender=invalid'),'#/answers/sample-used-phone/discussion?person=2061399008833188688');
 assert.equal(resolve('#/orbit/uncollected/topic'),'#/plaza');
 assert.equal(resolve('#/orbit/'+story.id+'/typo'),'#/w/'+story.id);
});
test('legacy q links retain selected author, stage, and after-answer choice',()=>{
 const stage=reader.scenes[0].stage;
 const hash='#/q/'+story.id+'/'+storyBranch.id+'?'+new URLSearchParams({person:reader.id,stage,after:'1'});
 const target=parseHash(resolve(hash));
 assert.equal(target.page,'question');
 assert.equal(target.person,reader.id);
 assert.equal(target.stage,stage);
 assert.equal(target.after,true);
});
test('saved travel stops change only their retired hrefs and keep the cursor at the same stop',()=>{
 const stop={id:story.id,kind:'planet',title:'保留原来的答主名',tone:'jade',
  href:'#/orbit/'+story.id+'/'+storyBranch.id+'?person='+reader.id};
 const second={id:'network:shenzhen',kind:'galaxy',title:'深圳去留',href:'#/network/shenzhen'};
 const migrated=migratePublicTrail([stop,second],stop.href,catalog);
 assert.deepEqual(migrated.stops[0],{...stop,href:resolve(stop.href)});
 assert.strictEqual(migrated.stops[1],second);
 assert.equal(migrated.trailCursor,migrated.stops[0].href);
 assert.match(stop.href,/#\/orbit/);
 assert.deepEqual(migratePublicTrail(migrated.stops,migrated.trailCursor,catalog),migrated);
});
test('random and source audit present public demo copy and do not link to retired features',()=>{
 const audit=auditView(get('audit-sample'));
 assert.match(audit,/href="#\/ask">从已收录的问题开始探索/);
 assert.match(audit,/打开知乎原回答/);
 assert.doesNotMatch(audit,/href="#\/(?:custom|dot|compare|orbit)\b/);
 assert.match(randomView({}),/让刘看山带你探索一个意想不到的未知世界。/);
});

test('a selected legacy comparison does not merge saved galaxy and planet links',()=>{
 const retired=comparisonLink(story,{_route:storyBranch.id,[storyBranch.id]:reader.id});
 const oldPlanet='#/orbit/'+story.id+'/'+storyBranch.id+'?person='+reader.id;
 const duo=[{id:story.id,kind:'galaxy',href:retired},{id:story.id,kind:'planet',href:oldPlanet}];
 const result=migratePublicTrail(duo,oldPlanet,catalog);
 assert.equal(result.stops[0].href,'#/w/'+story.id);
 assert.notEqual(result.stops[0].href,result.stops[1].href);
 assert.equal(result.stops[1].href,result.trailCursor);
});

test('all shipped topic, branch, author, continuation and Shenzhen share paths are routable',()=>{
 let authors=0;
 for (const row of catalog) {
  const root=branchLink(row);
  assert.equal(parseHash(root).id,row.id);
  assert.equal(resolve(root),root);
  for(const branch of row.branches){
   const current=branchLink(row,branch.id);
   assert.equal(parseHash(current).branch,branch.id);
   for(const {person,id} of galaxyPlanets(branch)){
    const target=row.format==='story'?readingLink(row,branch,person):branchLink(row,branch.id,'',id);
    assert.equal(parseHash(target).person,id);
    assert.equal(resolve(target),target);
    const historical='#/orbit/'+encodeURIComponent(row.id)+'/'+encodeURIComponent(branch.id)+'?person='+encodeURIComponent(id);
    assert.equal(resolve(historical),target);
    assert.equal(parseHash(target+'&after=1').after,true);
    authors++;
   }
  }
 }
 assert.ok(catalog.length>=190 && authors>500);
 for(const id of networkGalaxyIds){
  const {galaxy}=networkContext({id});
  for(const person of galaxy.people){
   const href='#/network/'+id+'/'+person.id+'/next';
   assert.equal(resolve(href),href);
   assert.equal(networkContext(parseHash(href)).person.id,person.id);
  }
 }
});
