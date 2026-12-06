import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hotGroups, editionLink } from '../src/zhihuEditions.js';
import { answersView } from '../src/views/discoveryCards.js';
import { makeCatalog } from '../src/discovery.js';
import { hotTopicsView } from '../src/views/plazaView.js';
import { branchLink,parseHash } from '../src/router.js';
import { sourceKey,sortAuthors,votesFor } from '../src/views/compactReader.js';

const load=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url),'utf8'));
const edition=load('zhihu-edition');
const hot=load('hot-snapshot');
const groups=hotGroups(hot,edition.hotAnswers);
const catalog=makeCatalog([], [...edition.collections,...groups]);

test('every fixed hot rank has same-question, unique and source-linked answers',()=>{
 assert.equal(edition.hotAsOf,hot.asOf);
 assert.equal(groups.length,14);
 assert.deepEqual(groups.map(group=>group.rank), hot.items.map(item=>item.rank));
 const seen=new Set();
 for (const item of catalog) {
  const people=item.branches[0].answers;
  assert.ok(people.length>=2);
  for (const person of people) {
   assert.equal(person.url,sourceKey(person.url));
   assert.ok(!seen.has(person.url));
   seen.add(person.url);
   assert.ok(person.summary.length>=25);
   if(item.isHot)assert.ok(person.url.startsWith(item.sourceUrl+'/answer/'));
   if(person.next)assert.ok(person.next.every(id=>id!==item.id && catalog.some(row=>row.id===id)));
  }
  assert.deepEqual(parseHash(editionLink(item)).branch,'discussion');
 }
 assert.ok(seen.size>=90);
 assert.ok(new Set(edition.collections.map(item=>item.category)).size>=8);
});
test('API batches render known votes first, real sources and an optional dedicated next-station view',()=>{
 const item=catalog.find(row=>row.id===groups[5].id), people=item.branches[0].answers;
 const first=sortAuthors(people)[0];
 const next=people.find(p=>p.next?.includes('edition-drawing'));
 const reader=answersView(item,'discussion',first.id,null,{catalog});
 assert.match(reader,new RegExp(`class="compact-answer" open data-author-id="${first.id}"`));
 assert.match(reader,/class="answer-analysis" hidden/);
 assert.match(reader,/AI 分析/);
 assert.match(reader,/知乎原答/);
 assert.match(reader,new RegExp(String(votesFor(first))+' 赞同'));
 const after=answersView(item,'discussion',next.id,null,{after:true,catalog});
 assert.match(after,/接下来想看什么/);
 assert.match(after,/#\/answers\/edition-drawing\/discussion/);
 assert.equal(branchLink(item),'#/answers/'+item.id+'/discussion');
});
test('fixed plaza displays ranks 1–5 and exposes exactly 6–10 behind the expansion',()=>{
 const page=hotTopicsView(hot,groups);
 const [list,control]=page.split('</ol>');
 assert.equal(list.match(/class="hot-rank"/g)?.length,10);
 assert.deepEqual([...list.matchAll(/<li data-extra-hot hidden>.*?<span class="hot-rank" aria-hidden="true">([0-9]+)</g)].map(match=>Number(match[1])),[6,7,8,9,10]);
 assert.match(control,/aria-controls="plaza-hot-list" aria-expanded="false">展开全部 10 个热点/);
 assert.doesNotMatch(page,new RegExp(groups[10].id));
});
