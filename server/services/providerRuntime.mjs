// A native API may require the global receiver in some Worker hosts.
export const platformFetch=(...args)=>globalThis.fetch(String(args[0]),args[1]);
export const providerError=(status,message,code,stage,extra={})=>Object.assign(new Error(message),{status,code,stage,...extra});

const durations={provider_busy:25,provider_quota:60,request_busy:3};
export function safeProviderDetails(error) {
 const code=typeof error?.code==='string'&&/^[a-z_]{2,35}$/.test(error.code)?error.code:'runtime_error';
 const stage=typeof error?.stage==='string'&&/^[a-z_]{2,25}$/.test(error.stage)?error.stage:'runtime';
 const status=Number.isInteger(error?.status)&&error.status>=400&&error.status<=599?error.status:502;
 const retryAfter=Number.isInteger(error?.retryAfter)&&error.retryAfter>0?Math.min(error.retryAfter,3600):durations[code];
 return {status,code,stage,...(retryAfter?{retryAfter}:{})};
}
export function transportError(error,stage) {
 // We inspect the exception locally to classify it, but do not expose the message/URL/stack.
 const description=typeof error?.message==='string'?error.message:'';
 const code=error?.name==='AbortError'||error?.name==='TimeoutError'?'provider_timeout':
   /illegal invocation|incompatible receiver|operation is not supported/i.test(description)?'transport_binding':
   /different request|another request|request context|I\/O context|not allowed.*scope/i.test(description)?'transport_context':
   /redirect/i.test(description)?'provider_redirect':'provider_transport';
 return providerError(code==='provider_timeout'?504:502,code==='provider_timeout'?'知乎查询超时，请重试。':'暂时连不上知乎，请稍后重试。',code,stage);
}
export function createStartLimiter({limit=5,windowMs=60_000,capacity=64,now=Date.now}={}) {
 const buckets=new Map();
 return id=>{
  const t=now();
  const old=buckets.get(id);
  const row=old?.until>t?old:{committed:0,reserved:0,until:t+windowMs};
  if(row.committed+row.reserved>=limit)throw providerError(429,'查询频繁，请稍后重试。','caller_rate','scheduler',{retryAfter:Math.max(1,Math.ceil((row.until-t)/1000))});
  row.reserved++;
  buckets.set(id,row);
  if(buckets.size>capacity)buckets.delete(buckets.keys().next().value);
  let settled=false;
  return accepted=>{
   if(settled)return;
   settled=true;
   row.reserved--;
   if(accepted)row.committed++;
   else if(row.committed===0&&row.reserved===0&&buckets.get(id)===row)buckets.delete(id);
  };
 };
}

// Scope is one service credential in one process / isolate. The waiter only receives a
// permit: the caller's own coroutine starts I/O, never the release callback.
export function createFifo({limit=1,capacity=4,waitMs=9_000}={}){
 let active=0;
 const waiting=[];
 const releaseFor=()=>{
  let released=false;
  return ()=>{
   if(released)return;
   released=true;active--;
   for(const next of waiting.splice(0,1)){
    active++;next.grant(releaseFor());
   }
  };
 };
 return function enter(signal){
  if(signal?.aborted)return Promise.reject(providerError(499,'查询已取消。','caller_cancelled','scheduler'));
  if(active<limit&&!waiting.length){active++;return Promise.resolve(releaseFor());}
  if(waiting.length>=capacity)return Promise.reject(providerError(429,'查询队列已满，请稍后重试。','queue_full','scheduler',{retryAfter:4}));
  return new Promise((resolve,reject)=>{
   let timer;
   const ticket={
    grant(release){cleanup();resolve(release);},
   };
   const cleanup=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);};
   const fail=error=>{
    const index=waiting.indexOf(ticket);
    if(index<0)return;
    waiting.splice(index,1);cleanup();reject(error);
   };
   const abort=()=>fail(providerError(499,'查询已取消。','caller_cancelled','scheduler'));
   waiting.push(ticket);
   timer=setTimeout(()=>fail(providerError(429,'等待查询超时，请稍后再试。','queue_timeout','scheduler',{retryAfter:4})),waitMs);
   signal?.addEventListener('abort',abort,{once:true});
  });
 };
}

export function createTTLCache({now=Date.now,capacity=64}={}){
 const rows=new Map();
 return {
  get(key){
   const item=rows.get(key);
   if(!item || item.until<=now()){rows.delete(key);return undefined;}
   return item.value;
  },
  put(key,value,ttl){
   for(const [old,item] of rows)if(item.until<=now())rows.delete(old);
   if(rows.has(key))rows.delete(key);
   rows.set(key,{until:now()+ttl,value});
   if(rows.size>capacity)rows.delete(rows.keys().next().value);
  },
 };
}

const origin='https://developer.zhihu.com';
const limits={search:'zhihu_search',answers:'question_discovery',analysis:'zhida_openai'};
const paths={quota:'/api/v1/quota',search:'/api/v1/content/zhihu_search',answers:'/api/v1/content/question_answers',analysis:'/v1/chat/completions',hot:'/api/v1/content/hot_list'};
const rejectClaim=(stage,retryAfter)=>providerError(429,'知乎额度暂不可用。','provider_quota',stage,{...(retryAfter?{retryAfter}:{})});
export function createProviderRuntime({secret,fetchImpl=platformFetch,now=Date.now,minGapMs=880,quotaMs=45_000,rawMs=120_000,onProviderDiagnostic}={}){
 const gates=new Map(), nextSearch=new Map(), blockers=new Map(), rawHeld=new Map();
 const raw=createTTLCache({now,capacity:48});
 let quota, quotaFlight;
 function report(error,extra={}){
  try{onProviderDiagnostic?.({...safeProviderDetails(error),...extra});}catch{}
 }
 async function transport(stage,{params,body,timeout=9500,trace,signal}={}){
  if(!secret)throw providerError(503,'当前预览未配置知乎实时检索。','missing_secret',stage);
  const gate=gates.get(stage)??createFifo({capacity:4});
  gates.set(stage,gate);
  const queued=now();
  const release=await gate(signal);
  const begin=now();
  try{
   const oldBlock=blockers.get(stage);
   if(oldBlock?.until>now())throw providerError(429,oldBlock.code==='provider_quota'?'知乎额度暂不可用。':'知乎限流，请稍后再试。',oldBlock.code,stage,{retryAfter:Math.ceil((oldBlock.until-now())/1000)});
   if(signal?.aborted)throw providerError(499,'查询已取消。','caller_cancelled','scheduler');
   if(stage==='search'){
    const wait=(nextSearch.get(stage)??0)-now();
    if(wait>0)await new Promise(resolve=>setTimeout(resolve,wait));
    nextSearch.set(stage,now()+minGapMs);
   }
   if(signal?.aborted)throw providerError(499,'查询已取消。','caller_cancelled','scheduler');
   if(limits[stage]){
    const snapshot=quota?.until>now()?quota.counts:null;
    if(!snapshot||!(snapshot[limits[stage]]>=1))throw rejectClaim(stage);
    snapshot[limits[stage]]--;
   }
   const u=new URL(paths[stage],origin);
   for(const [key,value] of Object.entries(params??{}))u.searchParams.set(key,String(value));
   const timeoutSignal=AbortSignal.timeout(timeout);
   const nativeSignal=signal&&typeof AbortSignal.any==='function'?AbortSignal.any([signal,timeoutSignal]):timeoutSignal;
   const start=now();
   trace?.call?.(stage);
   let response;
   try{
    response=await fetchImpl(u,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+secret,'X-Request-Timestamp':String(Math.floor(now()/1000)),'Content-Type':'application/json'},
     ...(body?{body:JSON.stringify(body)}:{}),redirect:'manual',signal:nativeSignal});
   }catch(error){
    if(signal?.aborted)throw providerError(499,'查询已取消。','caller_cancelled','scheduler');
    throw transportError(error,stage);
   }finally{trace?.timing?.(stage,now()-start);}
   const retryHint=response.headers.get('retry-after');
   const retryAfter=/^\d{1,5}$/.test(retryHint??'')?Math.max(1,Math.min(3600,Number(retryHint))):25;
   if(response.status>=300&&response.status<400)throw providerError(502,'知乎接口重定向，未继续请求。','provider_redirect',stage,{upstreamStatus:response.status});
   if(response.status===429)throw providerError(429,'知乎限流，请稍后再试。','provider_busy',stage,{retryAfter,upstreamStatus:response.status});
   if([401,403].includes(response.status))throw providerError(503,'当前知乎接口鉴权不可用。','provider_auth',stage,{upstreamStatus:response.status});
   if(!response.ok)throw providerError(502,'知乎暂未响应，请稍后重试。','provider_http',stage,{upstreamStatus:response.status});
   let data;
   try{data=await response.json();}
   catch{throw providerError(502,'知乎返回了无法读取的数据。','provider_json',stage);}
   if(!body&&data?.Code!==0){
    if(data?.Code===20001)throw providerError(503,'当前知乎接口鉴权不可用。','provider_auth',stage,{upstreamCode:20001});
    if(data?.Code===30001)throw providerError(429,'知乎限流，请稍后再试。','provider_busy',stage,{upstreamCode:30001});
    if(data?.Code===30002)throw providerError(429,'知乎额度暂不可用。','provider_quota',stage,{upstreamCode:30002});
    throw providerError(502,'知乎检索未成功，暂不能确认是否已有相关问题。','provider_rejected',stage,{upstreamCode:Number.isInteger(data?.Code)?data.Code:undefined});
   }
   return data;
  }catch(error){
   if(['provider_busy','provider_quota'].includes(error?.code)&&(error?.upstreamStatus||error?.upstreamCode)){
    blockers.set(stage,{code:error.code,until:now()+safeProviderDetails(error).retryAfter*1000});
    if(error.code==='provider_quota'&&quota&&limits[stage])quota.counts[limits[stage]]=0;
   }
   report(error,{queueMs:Math.max(0,begin-queued),...(Number.isInteger(error?.upstreamStatus)?{upstreamStatus:error.upstreamStatus}:{}),...(Number.isInteger(error?.upstreamCode)?{upstreamCode:error.upstreamCode}:{})});
   throw error;
  } finally{release();}
 }
 async function queryQuota({timeout=9500,trace,signal}={}){
  if(quota?.until>now()){trace?.hit?.('quota');return {...quota.counts};}
  if(quotaFlight){trace?.hit?.('quota_pending');return {...await quotaFlight};}
  const pending=transport('quota',{params:{APIIDs:Object.values(limits).join(',')},timeout,trace,signal}).then(({Data})=>{
   if(!Array.isArray(Data)||!Data.some(x=>Object.values(limits).includes(x?.APIID)))throw providerError(502,'知乎未返回可用额度状态。','provider_shape','quota');
   const counts=Object.fromEntries(Object.values(limits).map(id=>{
    const n=Number(Data.find(x=>x?.APIID===id)?.RemainingQuota);
    return [id,Number.isFinite(n)&&n>=0?Math.floor(n):0];
   }));
   quota={until:now()+quotaMs,counts};
   return counts;
  }).finally(()=>{if(quotaFlight===pending)quotaFlight=null;});
  quotaFlight=pending;
  return {...await pending};
 }
 function compactRows(stage,data){
  if(!Array.isArray(data?.Data?.Items))throw providerError(502,'知乎未返回完整检索结果。','provider_shape',stage);
  const receivedAt=now();
  return data.Data.Items.slice(0,20).filter(x=>x&&typeof x==='object').map(x=>Object.fromEntries(Object.entries({
   Url:typeof x.Url==='string'?x.Url.slice(0,300):undefined,Title:typeof x.Title==='string'?x.Title.slice(0,240):undefined,
   ContentText:typeof x.ContentText==='string'?x.ContentText.slice(0,5400):undefined,Summary:typeof x.Summary==='string'?x.Summary.slice(0,5400):undefined,
   AuthorName:typeof x.AuthorName==='string'?x.AuthorName.slice(0,100):undefined,VoteUpCount:Number.isSafeInteger(x.VoteUpCount)&&x.VoteUpCount>=0?x.VoteUpCount:undefined,_receivedAt:receivedAt,
  }).filter(([,v])=>v!==undefined)));
 }
 async function content(stage,params,options={}){
  const key=stage+':'+JSON.stringify(Object.entries(params).sort(([a],[b])=>a.localeCompare(b)));
  const saved=raw.get(key);
  if(saved!==undefined){options.trace?.hit?.(stage);return saved;}
  const running=rawHeld.get(key);
  if(running){options.trace?.hit?.(stage+'_pending');return running;}
  if(rawHeld.size>=12)throw providerError(429,'查询队列已满，请稍后重试。','queue_full','scheduler',{retryAfter:4});
  const task=(async()=>{
   if(limits[stage])await queryQuota(options);
   const data=await transport(stage,{...options,params});
   const rows=compactRows(stage,data);
   if(rawMs>0)raw.put(key,rows,rows.length?rawMs:Math.min(rawMs,45_000));
   return rows;
  })().finally(()=>rawHeld.delete(key));
  rawHeld.set(key,task);return task;
 }
 return {
  queryQuota,
  content,
  async analyze(body,options={}){await queryQuota(options);return transport('analysis',{...options,body});},
  async hot(params={Limit:10}){return transport('hot',{params});},
 };
}
let nodeRuntime;
export function getNodeProviderRuntime(secret){
 if(!nodeRuntime||nodeRuntime.secret!==secret)nodeRuntime={secret,runtime:createProviderRuntime({secret,onProviderDiagnostic:info=>console.warn('zhitu.provider',JSON.stringify(info))})};
 return nodeRuntime.runtime;
}

// A follower can leave without aborting the request that owns shared outbound I/O.
export function awaitInContext(work,signal){
 if(!signal)return work;
 if(signal.aborted)return Promise.reject(providerError(499,'查询已取消。','caller_cancelled','scheduler'));
 return new Promise((resolve,reject)=>{
  const stop=()=>{cleanup();reject(providerError(499,'查询已取消。','caller_cancelled','scheduler'));};
  const cleanup=()=>signal.removeEventListener('abort',stop);
  signal.addEventListener('abort',stop,{once:true});
  work.then(value=>{cleanup();resolve(value);},error=>{cleanup();reject(error);});
 });
}
