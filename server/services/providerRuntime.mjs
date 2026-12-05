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
