import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {answerLead,storedExcerpt} from '../src/answerReader.js';
import {authorCards,wholeStory} from '../src/views/compactReader.js';
import {asExploreCollections} from '../../shared/explore-sources.mjs';
import {hotGroups} from '../src/zhihuEditions.js';
import {renderDot} from '../src/dot-view.js';
import {fromHash,getGalaxy} from '../src/dot-route.js';

const load=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const views=[
 ...load('answer-collections').collections,
 ...load('zhihu-edition').collections,
 ...load('knowledge-samples').collections,
 ...load('relationship-exploration').collections,
 ...asExploreCollections(load('explore-archive').groups,{guides:load('archive-reading-guides')}),
 ...hotGroups(load('hot-snapshot'),load('zhihu-edition').hotAnswers)
];
const previews=html=>[...html.matchAll(/<span class="answer-card-preview(?: compact-excerpt)?">([^<]+)<\/span>/gu)].map(match=>match[1]);

test('a one-sentence answer keeps its exact first line; long leads do not trim the expanded content',()=>{
 const short='先排除窗户、门缝和管道等容易查的部分。';
 const longer='墙'.repeat(250);
 assert.equal(answerLead([short]),short);
 assert.equal(Array.from(answerLead([longer])).length,161);
 assert.ok(answerLead(['','  第一段。',' 第二段。 ']).includes('第二段。'));
 const html=authorCards([{id:'3',author:'租房答主',url:'https://www.zhihu.com/question/1/answer/3',summary:short+'\n\n'+longer}],{editorial:true});
 assert.equal(previews(html).length,1);
 assert.match(html,/<details class="compact-answer" data-author-id="3">/);
 assert.ok(html.includes(longer));
 assert.doesNotMatch(html,/原文依据/);
});
test('every shipped answer, archived reading guide and hot item has a non-empty collapsed preview',()=>{
 let total=0;
 for(const row of views)for(const branch of row.branches){
  const html=authorCards(branch.answers,{editorial:true,readingMode:row.readingMode});
  assert.equal(previews(html).length,branch.answers.length,row.id);
  assert.ok(!previews(html).some(p=>p.includes('此条仅收录')||p.includes('暂无可显示')),row.id);
  total+=branch.answers.length;
 }
 for(const row of load('worldlines').worldlines)for(const branch of row.branches){
  const html=authorCards(branch.narrators);
  assert.equal(previews(html).length,branch.narrators.length,row.id);
  assert.ok(branch.narrators.every(person=>wholeStory(person).paragraphs.length));
  total+=branch.narrators.length;
 }
 assert.ok(total>540, 'all content populations are covered');
});
test('the Shenzhen reader previews every closed card and shows one full body without duplicating the lead',()=>{
 for(const id of ['shenzhen','housing','commute','schooling']){
  const people=getGalaxy(id).galaxy.people;
  const collapsed=renderDot(fromHash('#/network/'+id));
  assert.equal(previews(collapsed).length,people.length);
  const expanded=renderDot(fromHash('#/network/'+id+'/'+people[0].id));
  assert.equal(previews(expanded).length,people.length-1);
  assert.match(expanded,/class="dot-story" role="region"/);
  assert.ok(expanded.includes(people[0].story.at(-1)));
 }
});
test('an excerpt-only card stays readable and never renders unsafe or withheld source material',()=>{
 const readable='https://www.zhihu.com/question/1/answer/2';
 const withheld='https://www.zhihu.com/question/2112550755710269093/answer/2';
 const quote='<b>已有摘录</b>';
 assert.equal(storedExcerpt(withheld,quote),'');
 const base={id:'a',author:'甲',excerpt:quote};
 const text=authorCards([{...base,url:readable}],{editorial:true});
 assert.match(text,/原帖摘录：&lt;b&gt;已有摘录/);
 assert.match(text,/<blockquote class="answer-original-quote">/);
 assert.doesNotMatch(text,/<b>已有摘录<\/b>/);
 const restricted=authorCards([{...base,url:withheld}],{editorial:true});
 assert.match(restricted,/此条仅收录原文链接/);
 assert.doesNotMatch(restricted,/已有摘录/);
});
