import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { advance, atChoice, forReading } from '../src/store.js';
import { choiceView } from '../src/views/choiceView.js';
import { journeyView } from '../src/views/journeyView.js';
import { worldlineView, verifiedNextQuestions } from '../src/views/worldlineView.js';
import { sortAuthors, sourceKey, wholeStory } from '../src/views/compactReader.js';
import { nextReadingLink, parseHash } from '../src/router.js';
const questions=JSON.parse(fs.readFileSync(new URL('../public/data/worldlines.json',import.meta.url),'utf-8')).worldlines.map(forReading);
const q=questions.find(x=>x.id==='grad-four-paths');
const route=q.routes.find(x=>x.id==='direct-tech');
const people=route.narrators;
const state=advance(q,atChoice(q.id),'choose',route.id);

test('only the redundant banner is removed from recommendation base',()=>{
 const recommendations=journeyView({stops:[],selections:{}},[],null);
 assert.match(recommendations,/为你推荐的问题/);
 assert.doesNotMatch(recommendations,/调整刘看山搭配|在深圳工作多年|<h1>推荐与续读/);
});

test('base recommendations open the question instead of resuming its saved reader',()=>{
 const saved=nextReadingLink(q,route,people[0]);
 const markup=journeyView({stops:[
   {id:q.id,href:'#/w/grad-four-paths/direct-tech',kind:'galaxy',tone:'blue'},
   {id:q.id,href:saved,kind:'planet',tone:'blue'},
 ],selections:{}},[q]);
 assert.match(markup,/href="#\/w\/grad-four-paths" data-journey-stop="grad-four-paths"/);
 assert.ok(!markup.includes(saved));
});

test('four routes are full-width clickable galaxy rows, not a map or card grid',()=>{
 const show=choiceView(q,{featured:true});
 assert.equal((show.match(/class="journey-suggestion surface compact-galaxy"/g)||[]).length,4);
 assert.doesNotMatch(show,/choice-grid|course-canvas|读这条路的故事|答主星系图/);
 assert.match(show,/#\/w\/grad-four-paths\/direct-tech/);
});
test('the reader shows the story and keeps the source link before the next question',()=>{
 const html=worldlineView(q,state,{questions});
 assert.equal((html.match(/class="compact-answer"/g)||[]).length,2);
 for(const author of people){
  const parts=wholeStory(author);
  assert.ok(parts.paragraphs.length>=3);
  for(const p of parts.paragraphs)assert(html.includes(p));
 }
 assert.match(html,/阅读知乎原答全文/);
 assert.match(html,/class="answer-guide"/);
 assert.doesNotMatch(html,/AI 分析|在知乎查看完整原帖|继续追问/);
 assert.doesNotMatch(html,/星球航线|下一幕|上一幕|跃迁到|分享问题|答主星系图/);
 const hash=nextReadingLink(q,route,people[0]);
 assert.equal(parseHash(hash).after,true);
 const chooser=worldlineView(q,state,{after:people[0].id,questions});
 assert.match(chooser,/接下来想看什么/);
 assert.match(chooser,/data-step-fallback="#\/w\/grad-four-paths\/direct-tech\?person=/);
 assert.match(chooser,/结束探索，生成海报/);
 assert.doesNotMatch(chooser,/回「直接进厂工作」换答主|返回刚才的回答继续探索/);
 assert.match(chooser,/#\/w\/bigtech-vs-civil-service/);
 assert.doesNotMatch(chooser,/compact-story/);
 assert.deepEqual(verifiedNextQuestions(q,{id:'unreviewed'},questions),[]);
});
test('exact canonical source vote number ranks first, missing values stay at end',()=>{
 const a={sourceUrl:'https://www.zhihu.com/question/1/answer/2?utm_source=x'};
 const b={sourceUrl:'https://zhuanlan.zhihu.com/p/3'};
 const c={sourceUrl:'https://www.zhihu.com/question/4/answer/5'};
 assert.equal(sourceKey(a.sourceUrl),'https://www.zhihu.com/question/1/answer/2');
 assert.deepEqual(sortAuthors([c,a,b],{'https://www.zhihu.com/question/1/answer/2':0,'https://zhuanlan.zhihu.com/p/3':9}),[b,a,c]);
});

test('Eden branches to business while Fang continues with frontline work, without hot topics',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../public/data/answer-collections.json',import.meta.url),'utf8'));
 const group=q.routes.find(entry=>entry.id==='civil-entry');
 const chosen=advance(q,atChoice(q.id),'choose',group.id);
 const catalog=[...questions,...data.collections.map(item=>({...item,format:'answers'})),{
   id:'hot-distraction',isHot:true,title:'空窗失业又考虑做生意？',format:'answers',branches:[{
     id:'discussion',name:'讨论',answers:[{id:'dummy'}],
   }],
 }];
 const eden=worldlineView(q,chosen,{after:'eden-county',questions,catalog});
 const fang=worldlineView(q,chosen,{after:'fangcunjian-20y',questions,catalog});
 assert.ok(eden.includes('#/answers/career-freelance-entrepreneur/small-business'));
 assert.ok(eden.includes('#/answers/public-or-company/leave'));
 assert.ok(fang.includes('#/answers/public-or-company/public'));
 assert.doesNotMatch(fang,/hot-distraction|career-freelance-entrepreneur|空窗/);
 assert.doesNotMatch(eden,/hot-distraction|空窗/);
});
