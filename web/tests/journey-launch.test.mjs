import { readFileSync } from 'node:fs';
import { makeCatalog } from '../src/discovery.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flightSteps, optionsForStep, contextMatch, selectedGear, chooseFlightOption, recommendFlights } from '../src/flight.js';
import { rankFeatured } from '../src/plazaRank.js';
import { hotTopicsView } from '../src/views/plazaView.js';
import { pickRandomGalaxy } from '../src/views/randomView.js';
import { parseHash } from '../src/router.js';
import { journeyEntryView } from "../src/views/journeyView.js";
import { homeLead, homeFocus } from '../src/brand.js';

test('the homepage uses the new two-part headline',()=>{
 assert.equal(homeLead,'答案之外，');
 assert.equal(homeFocus,'还有整个世界。');
 assert.match(journeyEntryView([]),/答案之外，还有<span>整个世界。<\/span>/);
});
test('age and childhood filter real options; old choices that become incompatible are cleared',()=>{
 assert.deepEqual(flightSteps.map(x=>x.id),['age','childhood','fork']);
 assert.equal(flightSteps[0].options.length,3);
 assert.equal(selectedGear({age:'25-plus'}).length,2);
 const ids=(age,childhood)=>optionsForStep(flightSteps[2],{age,childhood}).map(x=>x.id);
 assert.ok(ids('under-18','rural').includes('school-life'));
 assert.ok(ids('18-24','rural').includes('first-job'));
 assert.ok(!ids('25-plus','rural').includes('first-job'));
 assert.ok(!ids('25-plus','rural').includes('domestic-grad'));
 assert.ok(ids('25-plus','rural').includes('family-care'));
 assert.ok(!ids('25-plus','city-childhood').includes('family-care'));
 assert.ok(ids('25-plus','moving-childhood').includes('new-environment'));
 assert.ok(!ids('25-plus','city-childhood').includes('new-environment'));
 const selections={age:'18-24',childhood:'rural',fork:'first-job'};
 assert.ok(chooseFlightOption(selections,flightSteps[0],'25-plus'));
 assert.equal(selections.fork,undefined);
 assert.equal(chooseFlightOption(selections,flightSteps[2],'first-job'),false);
 assert.deepEqual(contextMatch({topics:['rural','major','school']},{age:'under-18',childhood:'rural',fork:'education'}),
  {age:true,origin:true,fork:true,score:15});
 assert.deepEqual(recommendFlights([{id:'grad-four-paths',category:'university'},{id:'work',category:'career'}],selections).map(x=>x.item.id),['work']);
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
test('hot edition stays fixed and opens supported topics in the internal reader',()=>{
 const data={asOf:'2026-12-05T19:00:00Z',live:true,items:[{sourceUrl:'https://www.zhihu.com/question/12',title:'<b>热榜题</b>'},{sourceUrl:'https://other.example/question/12',title:'伪装热榜'}]};
 const page=hotTopicsView(data);
 assert.match(page,/固定热榜/);
 assert.match(page,/#\/answers\/hot-12\/discussion"/);
 assert.match(page,/&lt;b&gt;热榜题/);
 assert.doesNotMatch(page,/伪装热榜|知乎实时热榜|target="_blank"/);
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
test('personal recommendations keep the selected postgraduate direction and diversify the remaining choices',()=>{
 const data=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url),'utf8'));
 const catalog=makeCatalog(data('worldlines').worldlines,data('answer-collections').collections);
 const results=recommendFlights(catalog,{age:'18-24',fork:'domestic-grad'});
 const ids=results.map(row=>row.item.id);
 assert.equal(ids.length,4);
 assert.equal(ids[0],'study-domestic-vs-abroad');
 assert.ok(!ids.includes('work-vs-postgrad-retry')&&!ids.includes('grad-four-paths'));
 assert.ok(results.filter(({item})=>item.category==='university').length<=2);
 assert.ok(results.some(({item})=>item.category==='career'));
});
test('guided setup submits directly from a named option, with no separate Next control',()=>{
 const view=readFileSync(new URL('../src/views/journeyView.js',import.meta.url),'utf8');
 const setup=view.slice(view.indexOf('export function setupView'));
 assert.match(setup,/type="submit" name="experience"/);
 assert.doesNotMatch(setup,/type="radio"|查看推荐故事|>下一步/);
 assert.match(setup,/journey-previous/);
 const handler=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(handler,/event.submitter\?\.name === 'experience'/);
});
