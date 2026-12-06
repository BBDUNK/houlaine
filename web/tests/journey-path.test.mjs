import test from 'node:test';
import assert from 'node:assert/strict';
import { registerPath, resetTrail, restoreTrail, visitTrail } from '../src/journeyPath.js';
import { forReading, atChoice, advance } from '../src/store.js';
import { answersView } from '../src/views/discoveryCards.js';
import { worldlineView } from '../src/views/worldlineView.js';
import { renderDot } from '../src/dot-view.js';
import { fromHash } from '../src/dot-route.js';
import fs from 'node:fs';
const catalog=JSON.parse(fs.readFileSync(new URL('../public/data/worldlines.json',import.meta.url),'utf-8')).worldlines.map(forReading);
const fresh=()=>({stops:[],trailCursor:null});
const stop=(href,kind='galaxy')=>({href,title:href,kind});
test('rewind preserves a temporary tail; picking again discards it, even when revisiting the same answer',()=>{
 const path=fresh(),question=stop('question'),group=stop('branch'),first=stop('answer-a','planet'),next=stop('next');
 registerPath(path,[question,group,first]);visitTrail(path,next,true);
 visitTrail(path,group);
 assert.equal(path.trailCursor,'branch');
 assert.deepEqual(path.stops.map(s=>s.href),['question','branch','answer-a','next']);
 visitTrail(path,first,true);
 assert.deepEqual(path.stops.map(s=>s.href),['question','branch','answer-a']);
 visitTrail(path,group);
 const other=stop('answer-b','planet');
 visitTrail(path,other,true);
 assert.deepEqual(path.stops.map(s=>s.href),['question','branch','answer-b']);
 resetTrail(path);
 assert.deepEqual(path,fresh());
});
test('original link and back both precede onward, for the ordinary and Shenzhen readers',()=>{
 const q=catalog.find(x=>x.id==='grad-four-paths');
 const route=q.routes[0];
 const s=advance(q,atChoice(q.id),'choose',route.id);
 const rendered=worldlineView(q,s,{person:route.narrators[0].id,questions:catalog});
 assert.ok(rendered.indexOf('阅读知乎原答全文')>=0);
 const onward='沿这段经历继续看看';
 assert.ok(rendered.includes('>沿这段经历继续看看</a>'));
 assert.ok(rendered.indexOf('阅读知乎原答全文')<rendered.indexOf(onward));
 assert.ok(rendered.indexOf('返回上一个问题')<rendered.indexOf(onward));
 const pilot=renderDot(fromHash('#/network/shenzhen/rex'));
 assert.ok(pilot.indexOf('返回上一个问题')>=0);
 assert.ok(pilot.includes('>沿这段经历继续看看</button>'));
 assert.ok(pilot.indexOf('返回上一个问题')<pilot.indexOf(onward));
});

test('renting and device questions have different continuation labels',()=>{
 const {collections}=JSON.parse(fs.readFileSync(new URL('../public/data/knowledge-samples.json',import.meta.url),'utf-8'));
 const rent=collections.find(item=>item.id==='sample-rent-inspect');
 const phone=collections.find(item=>item.id==='sample-used-phone');
 assert.match(answersView(rent,'discussion','2050203627273425450'),/href="[^"]*after=1">沿这段经历继续看看<\/a>/);
 assert.match(answersView(phone,'discussion','2061399008833188688'),/href="[^"]*after=1">前往下一个问题<\/a>/);
});


const topicStop = (id,href,kind='galaxy') => ({id,href,kind,title:id});
test('compare stages, orbit and branch views share one question node',()=>{
 const path=fresh();
 const id='study-domestic-vs-abroad';
 const compare=topicStop(id,'#/compare/'+id);
 const later=topicStop(id,compare.href+'?study-domestic=research-direction&_stage=3');
 const orbit=topicStop(id,'#/orbit/'+id+'/study-domestic?person=research-direction');
 const branch=topicStop(id,'#/w/'+id+'/study-domestic');
 for (const node of [compare,later,orbit,branch]) registerPath(path,[node]);
 assert.deepEqual(path.stops,[branch]);
 assert.equal(path.trailCursor,branch.href);
});

test('reading, follow-up and alternate authors reuse one planet per question',()=>{
 const path=fresh();
 const id='sample-used-phone';
 const question=topicStop(id,'#/answers/'+id+'/discussion');
 const author=topicStop(id,question.href+'?person=first','planet');
 const after=topicStop(id,author.href+'&after=1','planet');
 const other=topicStop(id,question.href+'?person=second','planet');
 registerPath(path,[question,author]);
 registerPath(path,[question,after]);
 assert.deepEqual(path.stops,[question,after]);
 registerPath(path,[question,other],true);
 assert.deepEqual(path.stops,[question,other]);
 assert.equal(path.trailCursor,other.href);
 const nextQuestion=topicStop('career-break','#/w/career-break');
 const nextAuthor=topicStop('career-break',nextQuestion.href+'/travel?person=third','planet');
 registerPath(path,[nextQuestion,nextAuthor],true);
 assert.deepEqual(path.stops,[question,other,nextQuestion,nextAuthor]);
 visitTrail(path,other);
 registerPath(path,[question,author],true);
 assert.deepEqual(path.stops,[question,author]);
});

test('saved duplicate nodes are collapsed without losing the selected view or future questions',()=>{
 const id='study-domestic-vs-abroad';
 const compare=topicStop(id,'#/compare/'+id);
 const later=topicStop(id,compare.href+'?_stage=3');
 const orbit=topicStop(id,'#/orbit/'+id+'/study-domestic');
 const author=topicStop(id,'#/w/'+id+'/study-domestic?person=research-direction','planet');
 const other=topicStop(id,'#/w/'+id+'/study-abroad?person=sydney-seven-years','planet');
 const end=topicStop('career-break','#/answers/career-break');
 const saved = [compare,later,orbit,author,other,end];
 assert.deepEqual(restoreTrail(saved,later.href),{
   stops:[later,other,end],trailCursor:later.href,
 });
 assert.deepEqual(restoreTrail(saved,author.href),{
   stops:[orbit,author,end],trailCursor:author.href,
 });
});
