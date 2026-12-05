import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAnswerReader} from '../services/answerReader.mjs';
import {makeSitesWorker} from '../sitesWorker.mjs';

const source='https://www.zhihu.com/question/111/answer/222';
const hint='该怎样检查一台二手电脑？';
const excerpt='答主说先当面验机，再核对购买记录，重要的是确认标识与外壳的序列号是否相同。随后测了电池健康状态和键盘。';
const analysis={paragraphs:[
 '作者把检查顺序分为现场核验和功能测试两步，看外观之前先确认身份和购机信息。',
 '接着才是测试电池和输入设备。材料只描述了这两项，没有提供验机软件的使用步骤。'],
 evidence:'购买记录，重要的是确认',comment:'它具体说明了先做什么，但没有给出故障排查清单。'};
function stub({mismatch=false,bad=false,unauth=false,discovery=false}={}){
 const calls=[];
 const fetchImpl=async(u,o)=>{
  assert.equal(u.origin,'https://developer.zhihu.com');
  assert.equal(o.redirect,'manual');
  if(unauth)assert.fail('should not have fetched upstream');
  calls.push([u.pathname,u.searchParams]);
  if(u.pathname==='/api/v1/quota')return Response.json({Code:0,Data:['zhihu_search','question_discovery','zhida_openai'].map(APIID=>({APIID,RemainingQuota:80}))});
  if(u.pathname==='/api/v1/content/zhihu_search')return Response.json({Code:0,Data:{Items:discovery?[]:[
   {Url:mismatch?'https://www.zhihu.com/question/111/answer/333':source+'?utm_source=test',ContentText:excerpt,VoteUpCount:0}
  ]}});
  if(u.pathname.endsWith('/question_answers'))return Response.json({Code:0,Data:{Items:discovery?[{Url:source,Summary:excerpt}]:[]}});
  assert.equal(u.pathname,'/v1/chat/completions');
  assert.match(JSON.parse(o.body).messages[0].content,/答主说先当面验机/);
  return Response.json({choices:[{message:{content:JSON.stringify(bad?{...analysis,evidence:'没有出现过的引文'}:analysis)}}]});
 };
 return {fetchImpl,calls};
}
test('raw reader returns only a short exact excerpt and true zero, never calls AI; click analyzes once',async()=>{
 const {fetchImpl,calls}=stub();
 const read=createAnswerReader({secret:'fixture',fetchImpl});
 const original=await read({source,hint});
 assert.ok(excerpt.startsWith(original.excerpt));
 assert.equal(original.excerpt.length,24);
 assert.equal(original.voteUpCount,0);
 assert.equal(calls.filter(([p])=>p==='/v1/chat/completions').length,0);
 const ai=await read({source,hint},{analyze:true});
 assert.deepEqual(ai,{...analysis,voteUpCount:0});
 assert.deepEqual(await read({source,hint},{analyze:true}),ai);
 assert.equal(calls.filter(([p])=>p==='/v1/chat/completions').length,1);
});
test('never uses a different author; preserves missing votes; rejects fabricated evidence',async()=>{
 const wrong=stub({mismatch:true});
 await assert.rejects(createAnswerReader({secret:'fixture',fetchImpl:wrong.fetchImpl})({source,hint},{analyze:true}),{status:422});
 assert.equal(wrong.calls.some(([p])=>p==='/v1/chat/completions'),false);
 const bad=stub({bad:true});
 await assert.rejects(createAnswerReader({secret:'fixture',fetchImpl:bad.fetchImpl})({source,hint},{analyze:true}),{status:502});
 const backup=stub({discovery:true});
 const result=await createAnswerReader({secret:'fixture',fetchImpl:backup.fetchImpl})({source,hint},{analyze:true});
 assert.equal(result.voteUpCount,null);
 assert.equal(result.comment,analysis.comment);
});
test('reader Worker denies unsigned and cross-origin requests',async()=>{
 const {fetchImpl}=stub({unauth:true});
 const worker=makeSitesWorker({}, {fetchImpl});
 const origin='https://preview.example';
 const url=origin+'/api/answer/analyze';
 const request=headers=>new Request(url,{method:'POST',body:JSON.stringify({source,hint}),headers:{'content-type':'application/json',...headers}});
 const env={ZHIHU_ACCESS_SECRET:'fixture'};
 assert.equal((await worker.fetch(request({origin}),env)).status,401);
 assert.equal((await worker.fetch(request({origin:'https://other.example','oai-authenticated-user-id':'owner'}),env)).status,403);
 assert.equal((await worker.fetch(request({origin,'oai-authenticated-user-id':'owner','content-type':'text/plain'}),env)).status,415);
});
