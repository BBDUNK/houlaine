import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {localMatches} from '../../shared/question-match.mjs';
import {getSamples,saveSample,sampleAsCollection,followUpLink,zhihuAskUrl} from '../src/askFlight.js';
import {askView} from '../src/views/askView.js';
import {parseHash,branchLink} from '../src/router.js';
import {makeCatalog} from '../src/discovery.js';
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
 assert.match(page,/继续追问/);
 assert.match(page,/阅读知乎原答全文/);
 assert.match(page,/AI 分析/);
});
test('only the confirmed nothing-found state offers asking on Zhihu',()=>{
 assert.match(askView({phase:'not_found'}),/去知乎提问/);
 assert.match(askView({phase:'not_found'}),new RegExp(zhihuAskUrl.replace('?','\\?')));
 assert.doesNotMatch(askView({phase:'error',error:'服务超时'}),/去知乎提问/);
 assert.doesNotMatch(askView({phase:'sources',sources:[]}),/去知乎提问/);
});
test('the selected prior question is recoverable under the empty input, not repeated as decoration',()=>{
 const topic=load('hot-snapshot').items[0].title;
 const route=parseHash(followUpLink(topic));
 assert.equal(route.about,topic);
 const page=askView({phase:'idle',about:route.about,input:''});
 const textareaEnd=page.indexOf('</textarea>');
 const preset=page.indexOf('data-value="'+topic+'"');
 assert.ok(textareaEnd>0 && preset>textareaEnd);
 assert.doesNotMatch(page,/从这里继续问：/);
});
