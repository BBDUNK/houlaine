import {sourceRef} from '../../shared/ask-schema.mjs';
import {branchLink,parseHash} from './router.js';
import {stateFor} from './answerStates.js';
import {networkEntry} from './network.js';

export function publicSource(person) {
 const ref=sourceRef(person?.sourceUrl??person?.url??person?.source);
 return ref?.id?ref.url:null;
}
function authorsOf(branch){return branch?.narrators??branch?.answers??[];}
function stableId(person){return String(person?.id??sourceRef(person?.url)?.id??'');}
export function locate(catalog, topicId, personId, branchId) {
 const item=catalog.find(row=>row.id===topicId);
 if(!item)return null;
 const branches=item.branches??[];
 const branch=branches.find(b=>b.id===branchId&&authorsOf(b).some(p=>stableId(p)===personId))
     ??branches.find(b=>authorsOf(b).some(p=>stableId(p)===personId));
 const raw=authorsOf(branch).find(p=>stableId(p)===personId);
 return raw?{item,branch,person:{...raw,id:personId}}:null;
}
export function continuationLink(topic, person, branch, nextQuestion) {
 const params=new URLSearchParams({about:topic.title,topic:topic.id,branch:branch??''});
 if(topic.isPrivateImport)params.set('live','1');
 if(person?.id)params.set('from',person.id);
 if(nextQuestion)params.set('prompt',nextQuestion);
 return '#/ask?'+params;
}
export function attachCarry(href, topicId, personId) {
 if(!topicId||!personId||!href||href.startsWith('#/network/'))return href;
 return href+(href.includes('?')?'&':'?')+new URLSearchParams({via:topicId,from:personId});
}
export function choicesFrom(item,person,catalog,visited=[],legacy=[]) {
 const source=publicSource(person);
 if(!source)return [];
 const seen=new Set([item.id,...visited]);
 const output=[];
 function add(id,reason,kind){
  if(!reason || seen.has(id))return;
  const target=catalog.find(row=>row.id===id&&row.branches?.some(b=>authorsOf(b).length));
  if(!target&&id!=='shenzhen-network')return;
  seen.add(id);
  const href=target?branchLink(target):networkEntry;
  output.push({id,title:target?.title??'在深圳工作多年，留下还是回老家？',href:attachCarry(href,item.id,stableId(person)),reason,kind,source});
 }
 if(!item.isPrivateImport)for(const edge of legacy) add(edge.to,edge.reason,'related');
 return output.slice(0,3);
}
export function carryFor(catalog,current,via,from) {
 if(!via||!from||!current||via===current.id)return null;
 const row=locate(catalog,via,from);
 if(!row)return null;
 const state=stateFor(row.person), source=publicSource(row.person);
 if(row.item.isPrivateImport && current.isPrivateImport && state && source)return {...row,source,state,edge:{kind:'state',reason:state.nextQuestion}};
 const match=choicesFrom(row.item,row.person,catalog,[],row.item.links??[]).find(edge=>edge.id===current.id);
 return match?{...row,edge:match,state,source:match.source}:null;
}
export function liveRequestContext(catalog, flight, topic, from) {
 const origin=locate(catalog,topic,from);
 const state=stateFor(origin?.person);
 if(!origin?.item.isPrivateImport||!state)return null;
 const x=flight.stops??[];
 const active=x.findIndex(row=>row.href===flight.trailCursor);
 const urls=x.slice(0,active+1).map(row=>catalog.find(item=>item.id===row.id&&item.isPrivateImport)?.sourceUrl).filter(Boolean);
 return {origin,state,excludeUrls:[...new Set([origin.item.sourceUrl,...urls.reverse()])].slice(0,8)};
}
export function reportRows(flight,catalog) {
 const stops=flight?.stops??[];
 const active=stops.findIndex(row=>row.href===flight.trailCursor);
 const rows=[];
 for(const row of stops.slice(0,active<0?0:active+1)){
  if(row.kind!=='planet')continue;
  const route=parseHash(row.href);
  const found=locate(catalog,route.id,route.person,route.branch);
  const p=found?.person, ctx=stateFor(p);
  if(!p||!found.item.isPrivateImport||!publicSource(p))continue;
  rows.push({title:found.item.title,author:p.author,href:row.href,source:publicSource(p),start:ctx?.start??'',outcome:ctx?.end??'',check:ctx?.nextQuestion??'',kind:ctx?.kind??''});
 }
 return rows.slice(-24);
}
const savedKey='zhitu-path-comparison-v1';
export function readPathSnapshot(storage=globalThis.localStorage) {
 try{
  const d=JSON.parse(storage?.getItem(savedKey)??'null');
  return Array.isArray(d)?d.slice(0,24).filter(x=>/^#\/(?:network|w|answers)\//.test(x?.href)&&sourceRef(x.source)?.id):[];
 }catch{return [];}
}
export function savePathSnapshot(rows,storage=globalThis.localStorage) {
 try {if(rows.length){storage.setItem(savedKey,JSON.stringify(rows.slice(0,24)));return true;}}catch{}
 return false;
}
export function clearPathSnapshot(storage=globalThis.localStorage) {
 try {storage.removeItem(savedKey);}catch{}
}
export function pathDifference(a,b) {
 let shared=0;
 while(shared<a.length&&shared<b.length&&a[shared].href===b[shared].href)shared++;
 return {shared,left:a.slice(shared),right:b.slice(shared)};
}
