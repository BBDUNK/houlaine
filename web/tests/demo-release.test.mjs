import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { asExploreCollections, sourceFamily } from '../../shared/explore-sources.mjs';
import { makeCatalog } from '../src/discovery.js';
import { recommendedQuestions } from '../src/relatedQuestions.js';
import { answersView } from '../src/views/discoveryCards.js';
import { demoVersionLabel } from '../src/demoVersion.js';
import { parseHash } from '../src/router.js';

const load = name => JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const archive = asExploreCollections(load('explore-archive').groups);
const catalog = makeCatalog(load('worldlines').worldlines,[
 ...load('answer-collections').collections,...load('knowledge-samples').collections,...load('zhihu-edition').collections,...archive
]);
test('expanded answers and legacy short guidance keep the verified source',()=>{
 const item=catalog.find(x=>x.id==='later-35-layoff-paths');
 const branch=item.branches.find(b=>b.id==='stay-or-downgrade');
 for(const p of branch.answers){
  const paragraphs=p.summary.split('\n\n');
  assert.ok(paragraphs.length>=2);
  const html=answersView(item,branch.id,p.url.split('/').at(-1));
  for(const paragraph of paragraphs) assert.ok(html.includes(paragraph));
  assert.match(html,/阅读知乎原文全文|阅读知乎原答全文/);
  assert.doesNotMatch(html,/原文依据/);
 }
 const original=branch.answers[0];
 const short={...original,summary:'旧素材只有一句导读。'};
 const legacy={...item,branches:[{...branch,answers:[short]}]};
 assert.match(answersView(legacy,branch.id,short.url.split('/').at(-1)),/编辑阅读提示/);
 assert.equal(demoVersionLabel,'测试版 1.6.5');
});
test('source-backed archive adds distinct families and labeled readable guide content',()=>{
 assert.equal(archive.length,76);
 assert.equal(new Set(archive.map(row=>sourceFamily(row.sourceUrl))).size,76);
 assert.equal(archive.flatMap(row=>row.branches[0].answers).length,88);
 for(const row of archive){
  assert.ok(row.branches[0].answers.every(p=>p.summary&&sourceFamily(p.url)===sourceFamily(row.sourceUrl)));
 }
 const row=archive[0];
 assert.match(answersView(row,'discussion',row.branches[0].answers[0].id),/编辑导读 · 非答主全文/);
});
test('next question follows the same branch’s individual answer, and excludes visited items',()=>{
 const item=catalog.find(x=>x.id==='later-35-layoff-paths');
 const branch=item.branches.find(b=>b.id==='stay-or-downgrade');
 const first=branch.answers.find(x=>x.author==='假如我是一只鹰');
 const second=branch.answers.find(x=>x.author==='jazzy');
 const a=recommendedQuestions(item,first,branch,catalog);
 const b=recommendedQuestions(item,second,branch,catalog);
 const ids = choices=>choices.map(row=>parseHash(row.href).id);
 assert.equal(ids(a)[0],'source-2042260787004176323');
 assert.equal(ids(b)[0],'bigtech-vs-civil-service');
 assert.ok(a.every(row=>row.reason)&&b.every(row=>row.reason));
 assert.ok(!ids(recommendedQuestions(item,first,branch,catalog,ids(a))).some(id=>ids(a).includes(id)));
 assert.deepEqual(recommendedQuestions({id:'new',title:'不相关的问题'},{title:'无法确认处境'},null,catalog),[]);
});
