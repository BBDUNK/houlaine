import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sourceFamily,asExploreCollections} from '../../shared/explore-sources.mjs';
import {makeCatalog} from '../src/discovery.js';
import {recommendedQuestions} from '../src/relatedQuestions.js';
import {verifiedNextQuestions} from '../src/views/worldlineView.js';
import {networkContext} from '../src/network.js';
import {parseHash} from '../src/router.js';
import {forReading} from '../src/store.js';

const load=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const groups=load('explore-archive').groups;
const guides=load('archive-reading-guides');
const romance=load('relationship-exploration').collections;
const catalog=makeCatalog(load('worldlines').worldlines.map(forReading),[
 ...load('answer-collections').collections,...load('zhihu-edition').collections,...load('knowledge-samples').collections,
 ...asExploreCollections(groups,{guides}),...romance,
]);
const networkRows=['shenzhen','commute','housing','schooling'].map(id=>{
 const galaxy=networkContext({id}).galaxy;
 return {id:'network:'+id,title:galaxy.title,branches:[{id,answers:galaxy.people}]};
});
const all=[...catalog,...networkRows];
const map=new Map(all.map(topic=>[topic.id,topic]));
const answers=(item,branch)=>item.branches.flatMap(b=>!branch||b.id===branch?(b.narrators??b.answers).map(p=>[b,p]):[]);
const options=(topic,branch,person,trail)=>{
 if(!topic.id.startsWith('network:'))return recommendedQuestions(topic,person,branch,catalog,trail,verifiedNextQuestions(topic,person,catalog));
 const context=networkContext({id:branch.id,person:person.id});
 const old=context.following.filter(x=>!trail.includes('network:'+x.id)).map(x=>({href:'#/network/'+x.id}));
 return [...old,...recommendedQuestions(topic,person,null,catalog,trail,[],{max:old.length?3:4})];
};
function hasDepth(topic,branch,person,trail,remaining,budget){
 if(remaining===0)return true;
 if(--budget.left<0)return false;
 for(const option of options(topic,branch,person,trail)){
  const route=parseHash(option.href);
  const id=route.page==='network'?'network:'+route.id:route.id;
  const next=map.get(id);
  if(!next||trail.includes(id))continue;
  for(const [b,p] of answers(next,route.branch)){
   if(hasDepth(next,b,p,[...trail,id],remaining-1,budget))return true;
  }
 }
 return false;
}
test('all supported reader origins, including Shenzhen, have at least one long non-repeating route',()=>{
 let checked=0;
 for(const q of all)for(const [b,p] of answers(q)){
  const minimum=q.id.startsWith('rel-next-')?10:7;
  assert.ok(hasDepth(q,b,p,[q.id],minimum,{left:1500}),[q.id,b.id,p.author,minimum].join(' '));
  checked++;
 }
 assert.ok(checked>=520);
});
test('expanded editorial guides cover every archived topic with at least two substantial paragraphs',()=>{
 assert.deepEqual(Object.keys(guides).sort(),groups.map(row=>row.id).sort());
 for(const guide of Object.values(guides))assert.ok(guide.length>=2&&guide.join('').length>=120);
 const item=catalog.find(row=>row.id==='source-p-648303441');
 assert.equal(item.branches[0].answers[0].summary.split('\n\n').length,3);
});
test('romance guides are source-backed with tested alternate paths and valid private-free links',()=>{
 assert.equal(romance.length,15);
 const cards=romance.flatMap(item=>item.branches[0].answers);
 assert.equal(cards.length,43);
 assert.equal(cards.filter(answer=>answer.sourceKind==='zhihu-search').length,19);
 assert.equal(new Set(cards.map(answer=>answer.url)).size,43);
 for(const card of cards){
  assert.ok(sourceFamily(card.url));
  assert.ok(card.summary.split('\n\n').length>=2);
  assert.ok((card.nextLinks??[]).every(link=>map.has(link.to)&&link.reason));
 }
 const split=map.get('rel-next-disagreement');
 const repair=answers(split).find(([,p])=>p.author==='心泉心理咨询');
 const breakup=answers(split).find(([,p])=>p.author==='芊小桌儿');
 assert.equal(parseHash(options(split,...repair,[])[0].href).id,'rel-next-try-again');
 assert.equal(parseHash(options(split,...breakup,[])[0].href).id,'rel-next-breakup');
});
