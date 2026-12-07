import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createQuestionAgent} from '../services/questionAgent.mjs';
import {makeSitesWorker} from '../sitesWorker.mjs';
const question='买二手手机怎么验机？';
const title='买二手手机怎么验机？';
const url='https://www.zhihu.com/question/111/answer/22';
const excerpt='对于面交，我先看外观和屏幕边框、按键与扬声器，再确认电池健康。之后逐个测相机，最后看当面登出并抹掉旧账号。用自己的卡打一通电话再付款，避免发现问题后无人配合。';
const row={ContentType:'Answer',Title:title,Url:url,ContentText:excerpt,AuthorName:'答主甲',VoteUpCount:17};
const ret=(value)=>Response.json(value);
const quota=(model=4)=>ret({Code:0,Data:[{APIID:'zhihu_search',RemainingQuota:5},{APIID:'question_discovery',RemainingQuota:1},{APIID:'zhida_openai',RemainingQuota:model}]});
const group={answers:[{id:'22',title:'当面逐项核验再付款',paragraphs:['答主选择线下当面交易，先检查外观和按键，顺手把扬声器和屏幕也过一遍，把明显损伤排除掉。','随后检查摄像头，确认旧设备已退出原主账号，还试着插自己的卡打了电话，最后才付款。','这份流程把外观、功能、账号和使用本人的手机卡分开测试，作者把付款放到了最后一项检查之后。'],evidence:'再确认电池健康。之后'}]};
function adapter({list=[row],code=0,model=4,reply=group}={}){
 const seen=[];
 return {seen,fetchImpl:async(url,init)=>{
  assert.equal(url.origin,'https://developer.zhihu.com');
  assert.equal(init.redirect,'error');
  seen.push(url.pathname);
  if(url.pathname.endsWith('/quota'))return quota(model);
  if(url.pathname.endsWith('/zhihu_search'))return ret({Code:code,Data:{Items:list}});
  if(url.pathname.endsWith('/question_answers'))return ret({Code:0,Data:{Items:[
    {Url:'https://www.zhihu.com/question/999/answer/818',Summary:excerpt},
    {Url:'https://www.zhihu.com/question/111/answer/22',Summary:excerpt}
  ]}});
  if(url.pathname.endsWith('/completions'))return ret({choices:[{message:{content:JSON.stringify(reply)}}]});
  throw Error('unexpected endpoint');
 }};
}
test('new question sample validates original URLs and short evidence; repeats reuse validated material',async()=>{
 const mock=adapter();const engine=createQuestionAgent({secret:'test',...mock,minGapMs:0});
 const result=await engine.search(question);
 assert.equal(result.status,'created');
 assert.equal(result.sample.id,'live-111');
 assert.equal(result.sample.answers.length,1);
 assert.equal(result.sample.answers[0].url,url);
 assert.equal(result.sample.answers[0].evidence,'再确认电池健康。之后');
 assert.equal(result.sample.answers[0].voteUpCount,17);
 const used=mock.seen.length; await engine.search(question); assert.equal(mock.seen.length,used);
});
test('empty search, partial sources, invalid AI citation, and rate failure are distinct',async()=>{
 const run=async opts=>createQuestionAgent({secret:'test',...adapter(opts),minGapMs:0}).search(question);
 assert.equal((await run({list:[]})).status,'not_found');
 assert.equal((await run({model:0})).status,'sources');
 assert.equal((await run({reply:{answers:[{...group.answers[0],evidence:'虚构了一个不存在的句子'}]}})).reason,'model-unverified');
 await assert.rejects(run({code:30001}),{status:429});
 await assert.rejects(run({code:90001}),{status:502});
});
test('private Worker needs Sites identity, same-origin POST and bounded JSON',async()=>{
 const worker=makeSitesWorker({'/index.html':['text/html',btoa('<p>ok</p>'),'"index"']},adapter());
 const mk=(url,options={})=>new Request(new URL(url,'https://site.test'),options);
 assert.equal((await worker.fetch(mk('/'))).status,200);
 assert.equal((await worker.fetch(mk('/api/health'),{})).status,200);
 const create=(headers,body)=>mk('/api/ask',{method:'POST',headers:{'Content-Type':'application/json',...headers},body});
 const body=JSON.stringify({question}),env={ZHIHU_ACCESS_SECRET:'test'};
 assert.equal((await worker.fetch(create({origin:'https://site.test'},body),env)).status,401);
 const identity={'oai-authenticated-user-id':'tester',origin:'https://site.test'};
 assert.equal((await worker.fetch(create({...identity,origin:'https://other.test'},body),env)).status,403);
 assert.equal((await worker.fetch(create(identity,'x'.repeat(3000)),env)).status,413);
 assert.equal((await worker.fetch(create(identity,body),env)).status,200);
});
test('created samples write curated, source-backed data to the signed-in owner only',async()=>{
 const dbMap=new Map();const calls=[];
 const DB={
  prepare(sql){return {bind(...params){
   calls.push([sql,params]);return {sql,params,async all(){return {results:(dbMap.get(params[0])??[]).map(payload=>({payload}))};}};
  }};},
  async batch(statements){const [owner,id,data]=statements[0].params;dbMap.set(owner,[data]);assert.equal(owner,'owner-A');assert.equal(id,'live-111');},
 };
 const worker=makeSitesWorker({},adapter());
 const origin='https://site.test';
 const env={DB,ZHIHU_ACCESS_SECRET:'test'};
 const send=new Request(origin+'/api/ask',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'owner-A'},
  body:JSON.stringify({question,private:'hidden-local-query-detail'})});
 const posted=await (await worker.fetch(send,env)).json();
 assert.equal(posted.persisted,true);
 const body=dbMap.get('owner-A')[0];assert.doesNotMatch(body,/hidden-local-query-detail/);
 async function rows(owner){return (await (await worker.fetch(new Request(origin+'/api/ask/samples',{headers:{'oai-authenticated-user-id':owner}}),env)).json()).samples;}
 assert.equal((await rows('owner-A'))[0].id,'live-111');
 assert.deepEqual(await rows('owner-B'),[]);
 assert.ok(calls.map(x=>x[0]).every(sql=>typeof sql==='string'&&sql.includes('?')));
});
