import assert from 'node:assert/strict';
import test from 'node:test';
import {sampleAsCollection} from '../src/askFlight.js';
import {makeCatalog} from '../src/discovery.js';
import {branchLink,parseHash} from '../src/router.js';
import {answersView} from '../src/views/discoveryCards.js';
import {askView} from '../src/views/askView.js';
import {journeyEntryView} from '../src/views/journeyView.js';
import {explorationReport} from '../src/views/explorationView.js';
import {attachCarry,carryFor,liveRequestContext,reportRows,pathDifference,savePathSnapshot,readPathSnapshot} from '../src/exploration.js';

const fixture=(id,title,answers)=>sampleAsCollection({id:'live-'+id,title,sourceUrl:'https://www.zhihu.com/question/'+id,answers:answers.map((a,i)=>({
 id:id+String(i+1),url:'https://www.zhihu.com/question/'+id+'/answer/'+id+String(i+1),author:a.author,summary:'这是一段仅用于自动化校验的测试内容，不属于上线的真实问题。',journey:a.journey,
}))});
const origin=fixture('311','测试问题：两个不同取舍',[
 {author:'答主甲',journey:{kind:'constraint',start:'环境只允许使用平板',choice:'用平板处理照片',end:'网盘不能预览 RAW 照片',nextQuestion:'RAW 照片怎么备份？',evidence:'网盘不能预览照片'}},
 {author:'答主乙',journey:{kind:'outcome',start:'开始在本地处理照片',choice:'保留电脑用全功能软件',end:'电脑承担工作室的批量修图',nextQuestion:'电脑上怎样批量修照片？',evidence:'电脑负责批量修图'}},
]);
const result=fixture('322','测试问题：如何留备份',[
 {author:'答主丙',journey:{kind:'constraint',start:'用网盘备份和预览 RAW 照片',startEvidence:'用网盘备份和预览照片',choice:'在另一设备上保留副本',end:'已备份但没有验证恢复',nextQuestion:'备份怎么测试恢复？',evidence:'备份还没有验证恢复'}},
]);
const catalog=makeCatalog([], [origin,result]);
const reading=(item,person)=>branchLink({...item,format:'answers'},'discussion',null,person);
const stops=(...visits)=>visits.map(([item,person])=>({id:item.id,kind:'planet',href:reading(item,person)}));

test('homepage renders a real search form rather than a curated answer path',()=>{
 const page=journeyEntryView({},[{id:'city-choice'}]);
 assert.match(page,/id="start-live-exploration"/);
 assert.match(page,/用知乎开始探索/);
 assert.doesNotMatch(page,/#\/network\/shenzhen|精选问题/);
});
test('two source-backed answers expose distinct remote questions',()=>{
 const pageA=answersView(origin,'discussion','3111',null,{catalog,after:true});
 const pageB=answersView(origin,'discussion','3112',null,{catalog,after:true});
 assert.match(pageA,/RAW\+%E7%85%A7%E7%89%87/);
 assert.match(pageB,/%E7%94%B5%E8%84%91%E4%B8%8A/);
 assert.match(pageA,/data-live-transition/);
 assert.match(pageA,/\/question\/311\/answer\/3111/);
 assert.match(pageB,/\/question\/311\/answer\/3112/);
 assert.match(pageA,/取舍/);
});
test('a recursive request excludes prior topics and preserves its source on the new answer page',()=>{
 const flight={stops:stops([origin,'3111'],[result,'3221']),trailCursor:reading(result,'3221')};
 const context=liveRequestContext(catalog,flight,result.id,'3221');
 assert.deepEqual(context.excludeUrls,[result.sourceUrl,origin.sourceUrl]);
 const link=attachCarry(reading(result,'3221'),origin.id,'3111');
 const params=parseHash(link);
 assert.equal(carryFor(catalog,result,params.via,params.from).source,origin.branches[0].answers[0].url);
 assert.equal(carryFor(catalog,result,params.via,'wrong'),null);
 assert.match(answersView(result,'discussion','3221',null,{catalog,via:params.via,from:params.from}),/相关取舍/);
});
test('the report reflects only visited answers up to the cursor and compares a saved alternate path',()=>{
 const past=stops([origin,'3111'],[result,'3221']);
 const full=reportRows({stops:past,trailCursor:past[1].href},catalog);
 assert.equal(full.length,2);
 assert.equal(reportRows({stops:past,trailCursor:past[0].href},catalog).length,1);
 const alt=stops([origin,'3112']);
 const now=reportRows({stops:alt,trailCursor:alt[0].href},catalog);
 const storage={setItem:(k,v)=>storage.v=v,getItem:()=>storage.v};
 assert.equal(savePathSnapshot(full,storage),true);
 assert.equal(pathDifference(readPathSnapshot(storage),now).shared,0);
 const page=explorationReport(now,readPathSnapshot(storage),{});
 assert.match(page,/换一种选择，后来有什么不同/);
 assert.match(page,/电脑上怎样批量修照片/);
 assert.match(page,/答主甲.*答主乙/s);
});
test('visited-only and uncertain replies never offer to publish; confirmed empty uses explicit link',()=>{
 assert.doesNotMatch(askView({live:true,phase:'sources',reason:'visited-only'}),/去知乎提问/);
 assert.match(askView({live:true,phase:'not_found'}),/去知乎提问/);
 assert.doesNotMatch(askView({live:true,phase:'not_found'}),/即将打开|复制失败/);
});
