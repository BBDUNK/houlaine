import {recommendedQuestions} from '../src/relatedQuestions.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sourceRef} from '../../shared/ask-schema.mjs';
import {contextualQuestion} from '../../shared/question-match.mjs';
import {makeCatalog} from '../src/discovery.js';
import {answersView} from '../src/views/discoveryCards.js';

const raw=JSON.parse(readFileSync(new URL('../public/data/knowledge-samples.json',import.meta.url),'utf8'));
const catalog=makeCatalog([],raw.collections);
test('released graph contains distinct source-backed reading across multiple sectors',()=>{
 const lookup=new Map(raw.collections.map(x=>[x.id,x]));
 const urls=new Set(), links=new Set();
 assert.ok(lookup.size>=35);
 assert.ok(new Set(raw.collections.map(x=>x.category)).size>=6);
 for(const topic of raw.collections){
  for(const answer of topic.branches[0].answers){
   const ref=sourceRef(answer.url);
   assert.equal(ref?.url,answer.url);
   assert.ok(ref.id);
   assert.ok(!urls.has(answer.url));
   urls.add(answer.url);
   assert.ok(answer.summary.split('\n\n').length>=2);
   assert.ok(answer.summary.length>=105);
  }
  for(const link of topic.links){
   assert.ok(lookup.has(link.to));
   assert.notEqual(link.to,topic.id);
   assert.ok(link.reason.length>=8);
   links.add(topic.id+'->'+link.to);
  }
 }
 assert.ok(urls.size>=100);
 assert.ok(links.size>=60);
 const sequence=['used-phone','battery','phone-transfer','photo-backup','storage','creative-storage'].map(s=>'sample-'+s);
 for(let i=0;i<sequence.length-1;i++)assert.ok(links.has(sequence[i]+'->'+sequence[i+1]));
});
test('next-step view shows a specific reason and skips visited places',()=>{
 const item=catalog.find(g=>g.id==='sample-battery'),author=item.branches[0].answers[0];
 const after=answersView(item,'discussion',author.id,null,{catalog,after:true,visited:['sample-electronics-reuse']});
 assert.match(after,/#\/answers\/sample-phone-transfer\/discussion/);
 assert.doesNotMatch(after,/#\/answers\/sample-electronics-reuse\/discussion/);
 assert.match(after,/如果换新机，先看迁移怎么避坑/);
 assert.doesNotMatch(after,/我想自己追问/);
 assert.equal(contextualQuestion('那要花多少钱？','换电池还是换手机？'),'要花多少钱?(关于换电池还是换手机)');
 assert.equal(contextualQuestion('电脑怎么看电池健康？','换电池还是换手机？'),'电脑怎么看电池健康?');
});

test('matching uses the ending, excludes hot topics and cannot reuse an early setback',()=>{
 const item={id:'example',title:'毕业后的选择'};
 const person={scenes:[{text:'刚毕业遇到空窗失业。'},{text:'后来开始摸索做生意。'}]};
 const candidate=(id,title,isHot)=>({id,title,isHot,format:'answers',branches:[{name:'真实答主',answers:[{id:'a',url:'https://www.zhihu.com/question/'+(100+id.length)+'/answer/900'}]}]});
 const list=[candidate('work-gap','失业后怎么过空窗期？'),candidate('hot-business','想创业怎么开店？',true),candidate('real-business','从小生意开始学创业？')];
 assert.deepEqual(recommendedQuestions(item,person,{},list).map(row=>row.href),['#/answers/real-business']);
 assert.deepEqual(recommendedQuestions(item,person,{},list,['real-business']),[]);
});
