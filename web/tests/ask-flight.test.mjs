import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {localMatches} from '../../shared/question-match.mjs';
import {getSamples,saveSample,sampleAsCollection,followUpLink,followUpTopic,followUpReaderLink} from '../src/askFlight.js';
import {askView} from '../src/views/askView.js';
import {parseHash,branchLink} from '../src/router.js';
import {makeCatalog} from '../src/discovery.js';
import {hotGroups} from '../src/zhihuEditions.js';
import {answersView} from '../src/views/discoveryCards.js';

const load=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url),'utf8'));
const corpus=makeCatalog([],load('knowledge-samples').collections);
const sample={id:'live-111',title:'买二手手机怎么验机',sourceUrl:'https://www.zhihu.com/question/111',answers:[
 {url:'https://www.zhihu.com/question/111/answer/22',title:'当面验机',author:'答主甲',summary:'线下面交时应逐项检查屏幕和按键。\n\n确认账号已注销之后，才从对方手中完成购买。'}
]};
test('specific question favors strong local synonyms, not generic overlap',()=>{
 assert.equal(localMatches('买二手iPhone怎么验机',corpus)[0].id,'sample-used-phone');
 assert.equal(localMatches('这种东西到底怎么选',corpus).length,0);
 assert.equal(localMatches('深海菠萝开源文物的飞行鞋',corpus).length,0);
 assert.equal(parseHash(followUpLink('下一站 <svg>')).about,'下一站 <svg>');
});
test('new samples survive reload and keep a canonical reader URL, with no raw query in storage',()=>{
 let raw;const storage={getItem:()=>raw,setItem:(k,v)=>raw=v};
 assert.equal(saveSample({...sample,question:'user personal note'},storage).id,'live-111');
 assert.doesNotMatch(raw,/personal note/);
 assert.equal(getSamples(storage).length,1);
 const [item]=makeCatalog([],[sampleAsCollection(getSamples(storage)[0])]);
 assert.equal(branchLink(item),'#/answers/live-111/discussion');
 assert.equal(saveSample({...sample,answers:[{...sample.answers[0],url:'https://www.zhihu.com/question/333/answer/44'}]},storage),null);
 const page=answersView(item,'discussion','22',null,{catalog:[item]});
 assert.match(page,/由此继续探索/);
 assert.match(page,/阅读知乎原答全文/);
 assert.doesNotMatch(page,/AI 分析/);
});
test('demo misses explain the limit and leave an offline question list instead of redirecting',()=>{
 const page=askView({phase:'demo_miss'},{catalog:corpus});
 assert.match(page,/额度限制/);
 assert.match(page,/站内暂未收录相近问题/);
 assert.match(page,/sample-used-phone/);
 assert.match(page,/查看全部/);
 assert.doesNotMatch(page,/去知乎提问|继续查知乎/);
});
test('the Bitcoin follow-up shows just one galaxy that goes straight to answer authors',()=>{
 const snapshot=load('hot-snapshot');
 const groups=makeCatalog([],hotGroups(snapshot,load('zhihu-edition').hotAnswers));
 const item=groups[0];
 const route=parseHash(followUpLink(item.title,item.id,'discussion'));
 const state={phase:'idle',about:route.about,topic:route.topic,fromBranch:route.fromBranch,input:''};
 const page=askView(state,{catalog:groups});
 assert.equal(route.about,item.title);
 assert.ok(page.indexOf('演示版暂不开放实时搜索')<page.indexOf('可直接追问'));
 assert.doesNotMatch(page,/<textarea|查找站内回答/);
 assert.equal((page.match(/class="journey-suggestion surface compact-galaxy"/g)??[]).length,1);
 assert.match(page,/#\/answers\/hot-2112653176428152060\/discussion/);
 assert.doesNotMatch(page,/沿用上一题|data-action="ask-example"|知途里已经有相近的问题/);
 assert.match(answersView(item,'discussion',null,null,{catalog:groups}),/aria-label="答主回答"/);
 const matched=askView({...state,phase:'local',items:[item,groups[1]]},{catalog:groups});
 assert.equal((matched.match(/class="journey-suggestion surface compact-galaxy"/g)??[]).length,1);
 assert.doesNotMatch(matched,/可直接追问|复仇者联盟/);
 assert.doesNotMatch(matched,/继续查知乎/);
});
test('a follow-up retains its original branch; unknown titles do not create fake galaxy links',()=>{
 const topic={id:'topic1',format:'answers',title:'熟悉的问题？',branches:[
  {id:'empty',answers:[]},{id:'a',answers:[{}]},{id:'b',answers:[{}]}
 ]};
 assert.equal(followUpTopic([topic],'熟悉的问题?',topic.id),topic);
 assert.equal(followUpReaderLink(topic,'b'),'#/answers/topic1/b');
 assert.equal(followUpReaderLink(topic,'invalid'),'#/answers/topic1/a');
 assert.equal(followUpTopic([topic],'不认识的题',topic.id),null);
 assert.equal(followUpTopic([topic],'',topic.id),topic);
 const page=askView({phase:'idle',about:'不认识的题'},{catalog:[topic]});
 assert.doesNotMatch(page,/可直接追问|compact-galaxy/);
 assert.match(page,/演示版暂不开放实时搜索/);
 assert.doesNotMatch(page,/<textarea|查找站内回答/);
 const fallback=askView({phase:'idle',about:'不认识的题'},{catalog:corpus});
 assert.match(fallback,/可以直接探索的问题/);
 assert.match(fallback,/#\/answers\/sample-used-phone/);
});

test('the demo search area is replaced by an informational placeholder',()=>{
 const page=askView({phase:'idle'},{catalog:corpus});
 assert.match(page,/ask-search-placeholder[^>]+aria-label="演示版搜索说明"/);
 assert.match(page,/演示版暂不开放实时搜索/);
 assert.doesNotMatch(page,/<form|<textarea|查找站内回答|输入感兴趣的问题/);
 assert.match(page,/可以直接探索的问题/);
 assert.match(page,/<a class="ask-plaza-link" href="#\/plaza\?section=featured">查看全部 \d+ 个支持的问题<\/a>/);
 assert.doesNotMatch(page,/<details|<summary/);
 assert.equal((page.match(/class="journey-suggestion surface compact-galaxy"/g)??[]).length,6);
});
