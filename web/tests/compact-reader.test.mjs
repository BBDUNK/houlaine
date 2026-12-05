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
test('four routes are full-width clickable galaxy rows, not a map or card grid',()=>{
 const show=choiceView(q,{featured:true});
 assert.equal((show.match(/class="journey-suggestion surface compact-galaxy"/g)||[]).length,4);
 assert.doesNotMatch(show,/choice-grid|course-canvas|读这条路的故事|答主星系图/);
 assert.match(show,/#\/w\/grad-four-paths\/direct-tech/);
});
test('the existing guide remains the default; real analysis is opt-in',()=>{
 const html=worldlineView(q,state,{questions});
 assert.equal((html.match(/class="compact-answer"/g)||[]).length,2);
 for(const author of people){
  const parts=wholeStory(author);
  assert.ok(parts.paragraphs.length>=3);
  for(const p of parts.paragraphs)assert(html.includes(p));
 }
 assert.match(html,/阅读知乎原答全文/);
 assert.match(html,/class="answer-guide"/);
 assert.match(html,/class="answer-analysis" hidden/);
 assert.match(html,/class="answer-original" hidden/);
 assert.doesNotMatch(html,/星球航线|下一幕|上一幕|跃迁到|分享问题|答主星系图/);
 const hash=nextReadingLink(q,route,people[0]);
 assert.equal(parseHash(hash).after,true);
 const chooser=worldlineView(q,state,{after:people[0].id,questions});
 assert.match(chooser,/接下来想看什么/);
 assert.match(chooser,/回「直接进厂工作」换答主/);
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
