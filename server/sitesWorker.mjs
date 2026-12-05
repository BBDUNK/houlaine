import {sampleFromPayload} from '../shared/ask-schema.mjs';
import {createQuestionAgent} from './services/questionAgent.mjs';

import {createAnswerReader} from './services/answerReader.mjs';
import {createStartLimiter,platformFetch,safeProviderDetails,createProviderRuntime} from './services/providerRuntime.mjs';

const json=(payload,status=200,extra={})=>Response.json(payload,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
const responses=['GET','HEAD'];
function reject(status,message) { return json({error:message},status); }
function rejectProvider(error){
 const {status,code,stage,retryAfter}=safeProviderDetails(error);
 return json({error:error?.status?error.message:'知乎接口暂未响应，本次不会跳转。',code,stage,...(retryAfter?{retryAfter}:{}),...(error?.trace?{trace:error.trace}:{})},status,retryAfter?{'Retry-After':String(retryAfter)}:{});
}
async function readBody(req) {
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')??''))return {response:reject(415,'请求格式必须是 JSON。')};
 const max=2048;
 if(Number(req.headers.get('content-length'))>max || !req.body)return {response:reject(413,'问题太长或为空。')};
 const reader=req.body.getReader(), parts=[];let size=0;
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.byteLength;
   if(size>max){await reader.cancel().catch(()=>{});return {response:reject(413,'问题太长。')};}
   parts.push(value);
  }
 }finally{reader.releaseLock();}
 const data=new Uint8Array(size);let i=0;
 for(const part of parts){data.set(part,i);i+=part.byteLength;}
 try {return {body:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data))};}
 catch {return {response:reject(400,'无法读取问题。')};}
}

export function makeSitesWorker(assetMap,{fetchImpl=platformFetch,observeProvider=info=>console.warn('zhitu.provider',JSON.stringify(info))}={}) {
 let service, answerService;
 let lastSecret, healthResult, healthPending;
 const rates=new Map(), reserveAsk=createStartLimiter();
 function asking(env){
  const secret=typeof env.ZHIHU_ACCESS_SECRET==='string'?env.ZHIHU_ACCESS_SECRET.trim():undefined;
  if(!service||lastSecret!==secret){
   lastSecret=secret;
   const runtime=createProviderRuntime({secret,fetchImpl,onProviderDiagnostic:observeProvider});
   service=createQuestionAgent({secret,runtime});
   answerService=createAnswerReader({secret,runtime});
   healthResult=undefined;
   healthPending=undefined;
  }
  return service;
 }
 async function providerHealth(env){
  const engine=asking(env);
  if(healthResult?.until>Date.now())return healthResult.value;
  if(healthPending)return healthPending;
  const pending=engine.health().then(value=>{
   if(service===engine)healthResult={value,until:Date.now()+(value.ok?60_000:15_000)};
   return value;
  }).finally(()=>{if(healthPending===pending)healthPending=undefined;});
  healthPending=pending;
  return pending;
 }
 return {async fetch(request,env={}) {
  const u=new URL(request.url), path=u.pathname, user=request.headers.get('oai-authenticated-user-id');
  if(path==='/api/health'&&request.method==='GET'){
   const data={ok:true,askAvailable:Boolean(env.ZHIHU_ACCESS_SECRET),sampleStorage:Boolean(env.DB),answerReaderAvailable:Boolean(env.ZHIHU_ACCESS_SECRET),generationAvailable:false};
   if(u.searchParams.get('check')==='zhihu')data.provider=await providerHealth(env);
   return json(data);
  }
  if(path==='/api/ask/samples' && request.method==='GET'){
   if(!user)return reject(401,'请登录知途验收账号。');
   if(!env.DB)return json({samples:[]});
   try{
    const {results}=await env.DB.prepare('SELECT payload FROM ask_samples WHERE owner_id=? ORDER BY updated_at DESC LIMIT 40').bind(user).all();
    const samples=(results??[]).flatMap(row=>{
     try{const sample=sampleFromPayload(JSON.parse(row.payload));return sample?[sample]:[];}catch{return [];}
    });
    return json({samples});
   }catch{return reject(503,'暂时无法读取已整理样本。');}
  }
  if(path==='/api/ask'){
   if(request.method!=='POST')return reject(405,'请提交问题。');
   if(!user)return reject(401,'请使用有权访问知途预览的账号登录。');
   if(request.headers.get('origin')!==u.origin)return reject(403,'请从知途页面提交问题。');
   const result=await readBody(request);
   if(result.response)return result.response;
   try{
    const data=await asking(env).search(result.body,{reserve:()=>reserveAsk(user),scope:user,signal:request.signal});
    const now=Date.now();
    const sample=data.status==='created'?sampleFromPayload(data.sample):null;
    let persisted=false;
    if(sample && env.DB && env.ZHIHU_ALLOW_ACCOUNT_PERSISTENCE==='1')try{
     const put=env.DB.prepare('INSERT INTO ask_samples (owner_id,sample_id,payload,updated_at) VALUES (?,?,?,?) ON CONFLICT(owner_id,sample_id) DO UPDATE SET payload=excluded.payload, updated_at=excluded.updated_at')
      .bind(user,sample.id,JSON.stringify(sample),now);
     const trim=env.DB.prepare('DELETE FROM ask_samples WHERE owner_id=? AND sample_id NOT IN (SELECT sample_id FROM ask_samples WHERE owner_id=? ORDER BY updated_at DESC LIMIT 40)')
      .bind(user,user);
     await env.DB.batch([put,trim]);
     persisted=true;
    }catch{/* Browser fallback keeps this result readable; input is never stored. */}
    return json({...data,...(sample?{sample}:{}),persisted});
   }
   catch(e){return rejectProvider(e);}
  }
  if(path==='/api/answer/original' || path==='/api/answer/analyze'){
   if(request.method!=='POST')return reject(405,'请从知途回答页提交。');
   if(!user)return reject(401,'请使用有权访问知途预览的账号登录。');
   if(request.headers.get('origin')!==u.origin)return reject(403,'请从知途页面提交。');
   const analyze=path.endsWith('/analyze');
   const key=user+':'+(analyze?'analysis':'metadata'), now=Date.now(), old=rates.get(key);
   const rate=old?.until>now?old:{count:0,until:now+60000};
   if(rate.count>=(analyze?5:12))return reject(429,'操作过快，请稍后再试。');
   rate.count++;rates.set(key,rate);
   if(rates.size>40)rates.delete(rates.keys().next().value);
   const result=await readBody(request);
   if(result.response)return result.response;
   asking(env);
   try{return json(await answerService(result.body,{analyze,scope:user,signal:request.signal}));}
   catch(e){return rejectProvider(e);}
  }
  if(path.startsWith('/api/'))return reject(404,'未找到接口。');
  if(!responses.includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  const asset=assetMap[path==='/'?'/index.html':path];
  if(!Array.isArray(asset))return new Response('未找到页面',{status:404});
  const [type,data,etag]=asset;
  const headers={'Content-Type':type,'ETag':etag,'X-Content-Type-Options':'nosniff',
   'Cache-Control':path.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache'};
  if(request.headers.get('if-none-match')===etag)return new Response(null,{status:304,headers});
  return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(data),c=>c.charCodeAt(0)),{headers});
 }};
}
