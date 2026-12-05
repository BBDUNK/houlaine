import {normalizeExploreRows} from '../../shared/explore-sources.mjs';
import {questionText,coreText} from '../../shared/question-match.mjs';

export function makeExploreSearch({request,now=Date.now}={}){
 const cache=new Map(),pending=new Map();
 let quota, quotaPending, nextRequestAt=0;
 const fail=(status,message)=>Object.assign(new Error(message),{status});
 async function free(){
  if(quota&&quota.until>now())return quota;
  if(quotaPending)return quotaPending;
  quotaPending=Promise.resolve().then(async()=>{
   const response=await request('/api/v1/quota',{params:{APIIDs:'zhihu_search'},timeoutMs:4000});
   const balance=Number(response?.Data?.find?.(x=>x.APIID==='zhihu_search')?.RemainingQuota);
   if(response?.Code!==0||!Number.isFinite(balance))throw fail(503,'无法确认知乎免费额度。');
   quota={balance,until:now()+60000};
   return quota;
  }).finally(()=>{quotaPending=null;});
  return quotaPending;
 }
 async function run(question){
  const allowance=await free();
  if(allowance.balance<1)throw fail(429,'知乎搜索免费额度暂不可用。');
  if(now()<nextRequestAt)throw fail(429,'正在查询，请稍后再试。');
  nextRequestAt=now()+1200;
  allowance.balance--;
  const r=await request('/api/v1/content/zhihu_search',{params:{Query:question,Count:10},timeoutMs:8000});
  if(r?.Code===30001)throw fail(429,'知乎搜索暂时限流。');
  if(r?.Code!==0||!Array.isArray(r.Data?.Items))throw fail(502,'暂无法取得知乎搜索结果。');
  return normalizeExploreRows(r.Data.Items).slice(0,8);
 }
 return async function search(value){
  const question=questionText(value).slice(0,90),key=coreText(question);
  if(key.length<3)throw fail(422,'问题太短。');
  if(cache.get(key)?.until>now())return cache.get(key).groups;
  if(pending.has(key))return pending.get(key);
  if(pending.size>=1)throw fail(429,'正在查询，请稍后再试。');
  const p=run(question).then(groups=>{
   cache.set(key,{groups,until:now()+(groups.length?20*60000:2*60000)});
   if(cache.size>96)cache.delete(cache.keys().next().value);
   return groups;
  }).finally(()=>pending.delete(key));
  pending.set(key,p);
  return p;
 };
}
