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
  assert.equal(init.redirect,'manual');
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
 const env={DB,ZHIHU_ACCESS_SECRET:'test',ZHIHU_ALLOW_ACCOUNT_PERSISTENCE:'1'};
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

test('verified per-answer state survives sample roundtrip, but weak or cross-source transitions do not',async()=>{
 // An exact same-source quote plus terminal nouns, not a copied answer ending.
 const valid={
  start:'二手手机买家准备线下见面交易',choice:'当面测试按键、账号和通话',
  end:'打一通电话后才付款',nextQuestion:'打一通电话后，还应核对什么？',evidence:'打一通电话再付款',
 };
 const create=async proposed=>{
  const mock=adapter({reply:{answers:[{...group.answers[0],journey:proposed}]}});
  return (await createQuestionAgent({secret:'test',...mock,minGapMs:0}).search(question)).sample;
 };
 const sample=await create(valid);
 assert.deepEqual(sample.answers[0].journey,valid);
 const {sampleFromPayload}=await import('../../shared/ask-schema.mjs');
 assert.deepEqual(sampleFromPayload(sample).answers[0].journey,valid);
 for(const proposed of [
   {...valid,evidence:'另外一篇原文的实际引用'},
   {...valid,end:'后来卖掉了二手笔记本'},
   {...valid,nextQuestion:'机械键盘的轴体怎么选？'},
   {...valid,nextQuestion:question},
   {...valid,nextQuestion:'打一通电话，如何植入恶意代码？'},
   {...valid,nextQuestion:'打一通电话，查看 https://fake.example 吗？'},
 ])assert.equal((await create(proposed)).answers[0].journey,undefined);
});

test('confirmed empty and related-source results reuse short cache, but weak results never signal a publish fallback',async()=>{
 let now=1_700_000_000_000;
 const empty=adapter({list:[]});
 const miss=createQuestionAgent({secret:'test',...empty,now:()=>now,minGapMs:0});
 assert.equal((await miss.search(question)).status,'not_found');
 let calls=empty.seen.length;
 await miss.search(question); assert.equal(empty.seen.length,calls);
 now+=45_001; await miss.search(question); assert.ok(empty.seen.length>calls);
 const partial=adapter({list:[{...row,Title:'周末有没有推荐徒步路线？'}]});
 const weak=createQuestionAgent({secret:'test',...partial,now:()=>now,minGapMs:0});
 assert.deepEqual(await weak.search(question),{status:'sources',reason:'search-inconclusive',sources:[]});
 calls=partial.seen.length;
 await weak.search(question); assert.equal(partial.seen.length,calls);
});

test('overlapping input shares one request; model quota and upstream failure remain retryable',async()=>{
 const mock=adapter();
 const engine=createQuestionAgent({secret:'test',...mock,minGapMs:0});
 const left=engine.search(question),right=engine.search(question);
 assert.equal(left,right);
 assert.equal((await left).status,'created');
 assert.equal(mock.seen.filter(p=>p.endsWith('/completions')).length,1);
 for(const unstable of [adapter({model:0}),adapter({code:90001})]){
  const query=createQuestionAgent({secret:'test',...unstable,minGapMs:0});
  for(let i=0;i<2;i++)await Promise.resolve().then(()=>query.search(question)).catch(()=>{});
  assert.equal(unstable.seen.filter(p=>p.endsWith('/quota')).length,1);
  assert.equal(unstable.seen.filter(p=>p.endsWith('/completions')).length,0);
 }
});

test('recursive remote search removes canonical visited questions before ranking, model, and persistence',async()=>{
 const nextUrl='https://www.zhihu.com/question/333/answer/44';
 const visited='https://www.zhihu.com/question/111?utm_source=external';
 const other={...row,Url:nextUrl,VoteUpCount:3,AuthorName:'新的真实答主'};
 const mock=adapter({list:[row,other],reply:{answers:[group.answers[0],{...group.answers[0],id:'44'}]}});
 const search=createQuestionAgent({secret:'test',...mock,minGapMs:0}).search;
 assert.equal((await search(question)).sample.sourceUrl,'https://www.zhihu.com/question/111');
 const advanced=await search({question,excludeUrls:[visited]});
 assert.equal(advanced.status,'created');
 assert.equal(advanced.sample.sourceUrl,'https://www.zhihu.com/question/333');
 assert.deepEqual(advanced.sample.answers.map(a=>a.url),[nextUrl]);
 const same=await search({question,excludeUrls:[url]});
 assert.equal(same,advanced);
 const exhausted=await search({question,excludeUrls:[visited,nextUrl]});
 assert.deepEqual(exhausted,{status:'sources',reason:'visited-only',sources:[]});
 assert.throws(()=>search({question,excludeUrls:['https://example.com/question/111']}),{status:422});
 assert.throws(()=>search({question,excludeUrls:Array(9).fill(visited)}),{status:422});
});

test('fallback search shortens the query without appending the public ending and never transmits visited URLs',async()=>{
 const asked=[];
 const fetchImpl=async(u)=>{
  if(u.pathname.endsWith('/quota'))return quota();
  if(u.pathname.endsWith('/zhihu_search')){asked.push(u.searchParams.get('Query'));return ret({Code:0,Data:{Items:[]}});}
  throw Error('Unexpected API endpoint');
 };
 const engine=createQuestionAgent({secret:'test',fetchImpl,minGapMs:0});
 await engine.search({question,excludeUrls:[url],endState:'线下验机后，二手手机已经当面付款'});
 assert.equal(asked[0],question.normalize('NFKC'));
 assert.match(asked[1],/二手手机.*验机/);
 assert.doesNotMatch(asked[1],/已经当面付款/);
 assert.ok(asked.every(x=>!x.includes('zhihu.com')));
 asked.length=0;
 await engine.search({question,endState:'另一位作者在学校租了一套房'});
 assert.ok(asked.every(x=>!x.includes('租了一套房')));
});

test('model can ground a current stated constraint without claiming a lived final outcome',async()=>{
 const source='这次比较的是平板和桌面设备，便携是前提。两台设备都用来处理比较常见的相机照片格式，比较不涉及视频剪辑或游戏场景。这是对具体需求的判断，不是说平板一无是处。平板处理大批量照片时依然受文件管理限制，整理外置硬盘与格式转换的效率不如电脑。没有写是否买了平板或者长期用了多久。';
 const item={...row,ContentText:source};
 const journey={
  kind:'constraint',
  start:'为了便携，对比平板与桌面设备',
  choice:'在外出便携和批量整理效率之间取舍',
  end:'平板处理大批量照片时受文件管理限制',
  nextQuestion:'平板文件管理受限时，外出怎么做照片备份？',
  evidence:'依然受文件管理限制',
 };
 const mock=adapter({list:[item],reply:{answers:[{
  id:'22',title:'比较实际文件处理条件',paragraphs:[
   '材料把使用场景限定在便携需求下，不是泛泛讨论所有平板能否替代电脑，也没有介绍购买结果。这里仅适用于材料所描述的工作流程和需求。',
   '答主具体比较过两类设备处理大量照片时的操作，认为整理外置存储和格式转换是平板现在面临的限制。',
  ],evidence:'依然受文件管理限制',journey,
 }]}});
 const decisions=[];
 const result=await createQuestionAgent({secret:'test',...mock,minGapMs:0,onJourneyDiagnostic:r=>decisions.push(r)}).search(question);
 assert.deepEqual(result.sample.answers[0].journey,journey);
 assert.deepEqual(decisions,['constraint']);
 const {sampleFromPayload,cleanAnswerJourney}=await import('../../shared/ask-schema.mjs');
 assert.equal(sampleFromPayload(result.sample).answers[0].journey.kind,'constraint');
 assert.equal(cleanAnswerJourney({...journey,kind:'guessed'}),null);
});

test('long model follow-ups are shortened only if the final clause preserves the evidence-linked topic',async()=>{
 const journey={
  start:'二手手机买家准备线下见面交易',choice:'当面测试按键、账号和通话',
  end:'打一通电话后才付款',
  evidence:'打一通电话再付款',
 };
 const valid='假如之前已经反复检查了特别多的项目并且实在拿不准怎么办，打一通电话后还应核对什么？';
 const unrelated='假如之前已经反复检查了特别多的项目并且实在拿不准怎么办，机械键盘轴体怎么选购？';
 for(const [nextQuestion,expect] of [[valid,'打一通电话后还应核对什么？'],[unrelated,undefined]]){
  const mock=adapter({reply:{answers:[{...group.answers[0],journey:{...journey,nextQuestion}}]}});
  const answer=(await createQuestionAgent({secret:'test',...mock,minGapMs:0}).search(question)).sample.answers[0];
  assert.equal(answer.journey?.nextQuestion,expect);
 }
});

test('title reordering keeps two concrete constraints but a generic overlap is not enough',async()=>{
 const {directTitleFit}=await import('../services/questionAgent.mjs');
 assert.ok(directTitleFit('年终奖没发该不该先提离职？','年底想跳槽,年终奖到底要不要等发了再走？离职怎么算')>=5);
 assert.ok(directTitleFit('网盘里的RAW格式照片怎么预览和管理？','FilesBox，能够预览编辑RAW图像的企业网盘')>=5);
 assert.equal(directTitleFit('网盘里的RAW格式照片怎么预览和管理？','有哪些比较好的网盘推荐使用？'),0);
});

test('worker retries failed provider preflight without consuming caller burst, reports only safe stage data',async()=>{
 const origin='https://site.test';
 let real=false;
 const observations=[];
 const mock=adapter();
 const worker=makeSitesWorker({},{
  observeProvider:x=>observations.push(x),
  async fetchImpl(u,init){
   if(!real)throw new TypeError('Illegal invocation; fixture text must not surface');
   return mock.fetchImpl(u,init);
  },
 });
 const env={ZHIHU_ACCESS_SECRET:'not-visible'};
 const ask=()=>new Request(origin+'/api/ask',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'tester'},body:JSON.stringify({question})});
 const bad=await worker.fetch(ask(),env);
 assert.equal(bad.status,502);
 assert.deepEqual(await bad.json(),{error:'暂时连不上知乎，请稍后重试。',code:'transport_binding',stage:'quota'});
 for(let i=0;i<6;i++)assert.equal((await worker.fetch(ask(),env)).status,502);
 assert.ok(observations.every(x=>x.code==='transport_binding'&&x.stage==='quota'&&Object.keys(x).every(k=>['status','code','stage','queueMs'].includes(k))));
 real=true;
 assert.equal((await worker.fetch(ask(),env)).status,200);
 const health=await worker.fetch(new Request(origin+'/api/health?check=zhihu'),env);
 const data=await health.json();
 assert.deepEqual(data.provider,{ok:true,searchAvailable:true,analysisAvailable:true});
 assert.doesNotMatch(JSON.stringify(data),/not-visible|RemainingQuota/);
});

test('Worker fetch rejects redirect without forwarding a credential; provider busy preserves bounded Retry-After',async()=>{
 let n=0;
 const events=[];
 const origin='https://site.test';
 const worker=makeSitesWorker({},{
  observeProvider:x=>events.push(x),
  async fetchImpl(url,init){
   assert.equal(url.origin,'https://developer.zhihu.com');
   assert.equal(init.redirect,'manual');
   n++;
   return n===1?new Response(null,{status:307,headers:{Location:'https://fixture.example/never-follow'}}):
     new Response(null,{status:429,headers:{'Retry-After':'19'}});
  },
 });
 const env={ZHIHU_ACCESS_SECRET:'fixture'};
 const ask=()=>new Request(origin+'/api/ask',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'tester'},body:JSON.stringify({question})});
 const redirect=await worker.fetch(ask(),env);
 assert.equal(redirect.status,502);
 assert.equal((await redirect.json()).code,'provider_redirect');
 assert.equal(n,1);
 const busy=await worker.fetch(ask(),env);
 assert.equal(busy.status,429);
 assert.equal(busy.headers.get('retry-after'),'19');
 assert.equal((await busy.json()).retryAfter,19);
 assert.equal(events[1].upstreamStatus,429);
});

test('cold/warm traces separate free quota, raw lookup and per-answer analysis by owner and history',async()=>{
 const mock=adapter();
 const engine=createQuestionAgent({secret:'test',...mock,minGapMs:0});
 const first=await engine.search({question,trace:true},{scope:'alice'});
 assert.equal(first.status,'created');
 assert.equal(first.trace.calls.quota,1);
 assert.equal(first.trace.calls.search,1);
 assert.equal(first.trace.calls.answers,1);
 assert.equal(first.trace.calls.analysis,1);
 assert.ok(Date.parse(first.sample.fetchedAt)>0);
 const warm=await engine.search({question,trace:true},{scope:'alice'});
 assert.deepEqual(Object.values(warm.trace.calls),[0,0,0,0]);
 assert.equal(warm.trace.cacheHits.assembled,1);
 const alternate=await engine.search({question,trace:true,excludeUrls:['https://www.zhihu.com/question/333']},{scope:'alice'});
 assert.deepEqual(Object.values(alternate.trace.calls),[0,0,0,0]);
 assert.equal(alternate.trace.cacheHits.analysis_answer,1);
 const other=await engine.search({question,trace:true},{scope:'bob'});
 assert.deepEqual(other.trace.calls,{quota:0,search:0,answers:0,analysis:1});
 assert.ok(other.trace.cacheHits.search);
 assert.doesNotMatch(JSON.stringify(other.trace),/alice|bob|买二手手机/);
});

test('verified source-first is model-free; same request details survive non-JSON analysis output',async()=>{
 const mock=adapter({reply:'模型没有返回可解析的 Markdown 或 JSON'});
 const engine=createQuestionAgent({secret:'test',...mock,minGapMs:0});
 const source=await engine.search({question,trace:true,mode:'sources'});
 assert.equal(source.reason,'analysis-deferred');
 assert.equal(source.trace.calls.analysis,0);
 assert.ok(source.sources.some(x=>x.url===url&&x.excerpt.length<=20&&excerpt.startsWith(x.excerpt)));
 const full=await engine.search({question,trace:true});
 assert.equal(full.reason,'model-unverified');
 assert.equal(full.trace.calls.search,0);
 assert.equal(full.trace.calls.analysis,1);
 assert.ok(full.sources.some(x=>x.url===url));
});

test('distinct asks enter a bounded FIFO in the granted request coroutine; abort releases its wait slot',async()=>{
 const seen=[];
 const future=()=>{let permit;const promise=new Promise(resolve=>{permit=resolve;});return {promise,permit};};
 const gate=future();
 const runtime={
  async content(type,params){
   if(type!=='search')throw Error('unexpected request');
   seen.push(params.Query);
   if(seen.length===1)await gate.promise;
   return [];
  },
 };
 const engine=createQuestionAgent({runtime,queueWaitMs:750});
 const p=['第一项热搜问题','第二项查询问题','第三项队列问题','第四项排队问题','第五项补充问题','第六项新加问题'];
 const x0=engine.search(p[0]);
 const canceled=new AbortController();
 const x1=engine.search(p[1],{signal:canceled.signal});
 const rejected=assert.rejects(x1,{code:'caller_cancelled'});
 const x2=engine.search(p[2]),x3=engine.search(p[3]),x4=engine.search(p[4]);
 assert.throws(()=>engine.search(p[5]),{code:'queue_full'});
 canceled.abort();
 await rejected;
 const x5=engine.search(p[5]);
 gate.permit();
 await Promise.all([x0,x2,x3,x4,x5]);
 assert.deepEqual(seen,[p[0],p[2],p[3],p[4],p[5]]);
});

test('provider response failures never become a confirmed search miss',async()=>{
 for(const [expected,produce] of [
  ['provider_busy',()=>Response.json({Code:30001,Data:{Items:[]}})],
  ['provider_quota',()=>Response.json({Code:30002,Data:{Items:[]}})],
  ['provider_auth',()=>new Response('',{status:401})],
  ['provider_auth',()=>new Response('',{status:403})],
  ['provider_auth',()=>Response.json({Code:20001})],
  ['provider_timeout',()=>{throw new DOMException('fixture','TimeoutError');}],
  ['provider_json',()=>new Response('not JSON',{status:200})],
  ['provider_shape',()=>Response.json({Code:0,Data:{unexpected:[]}})],
 ]){
  const fetchImpl=(u)=>u.pathname.endsWith('/quota')?quota():produce();
  const engine=createQuestionAgent({secret:'test',fetchImpl,minGapMs:0});
  await assert.rejects(engine.search({question,trace:true}),{code:expected,stage:'search'});
 }
});
