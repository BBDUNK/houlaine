import {sourceRef} from '../../shared/ask-schema.mjs';
import {branchLink,parseHash} from './router.js';
import {experienceFor,stateFor} from './answerStates.js';
import {rankTransitions} from '../../shared/state-match.mjs';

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
 if(person?.id)params.set('live','1');
 if(person?.id)params.set('from',person.id);
 if(nextQuestion)params.set('prompt',nextQuestion);
 return '#/ask?'+params;
}
export function attachCarry(href, topicId, personId) {
 if(!topicId||!personId||!href||href.startsWith('#/network/'))return href;
 return href+(href.includes('?')?'&':'?')+new URLSearchParams({via:topicId,from:personId});
}
const cache=new WeakMap();
export function indexExperiences(catalog) {
 const old=cache.get(catalog);if(old)return old;
 const out=catalog.filter(row=>!row.isHot).flatMap(item=>(item.branches??[]).flatMap(branch=>
  authorsOf(branch).flatMap(person=>{const value=experienceFor(person,item,branch);return value?[value]:[];})));
 cache.set(catalog,out);return out;
}
export function readerHref(x){
 const href=branchLink(x.item,x.branchId);
 if(x.item.format==='answers')return branchLink(x.item,x.branchId,null,x.personId);
 return href+'?'+new URLSearchParams({person:x.personId});
}
export function choicesFrom(item,person,catalog,visited=[]) {
 const row=locate(catalog,item.id,stableId(person));
 const node=row&&experienceFor(row.person,row.item,row.branch);
 if(!node?.end)return [];
 const list=indexExperiences(catalog);
 const used=new Set(visited);
 const visitedSources=new Set(list.filter(n=>used.has(n.topicId)).map(n=>n.source));
 return rankTransitions(node,list.filter(n=>!visitedSources.has(n.source)),visited).map(edge=>({
   ...edge,id:edge.target.topicId,title:edge.target.topicTitle,source:node.source,
   href:attachCarry(readerHref(edge.target),item.id,node.personId),
 }));
}
export function carryFor(catalog,current,via,from,personId){
 if(!via||!from||!current||via===current.id)return null;
 const row=locate(catalog,via,from);
 if(!row)return null;
 const origin=experienceFor(row.person,row.item,row.branch);
 if(!origin?.end)return null;
 const candidates=indexExperiences(catalog).filter(x=>x.topicId===current.id&&(!personId||x.personId===String(personId)));
 const target=rankTransitions(origin,candidates,[],1)[0];
 if(!target)return null;
 return {...row,origin,source:origin.source,state:stateFor(row.person,row.item,row.branch),edge:target};
}
export function liveRequestContext(catalog,flight,topic,from){
 const origin=locate(catalog,topic,from);
 const node=origin&&experienceFor(origin.person,origin.item,origin.branch);
 if(!node?.end)return null;
 const state=stateFor(origin.person,origin.item,origin.branch);
 const prefix=flight.stops??[];
 const active=prefix.findIndex(row=>row.href===flight.trailCursor);
 const ids=new Set(prefix.slice(0,active+1).map(x=>x.id));
 const refs=[node,...indexExperiences(catalog).filter(x=>ids.has(x.topicId)).reverse()].map(x=>{
  const ref=sourceRef(x.source);return ref?.questionUrl??ref?.url;
 }).filter(Boolean);
 return {origin,node,state,excludeUrls:[...new Set(refs)].slice(0,8)};
}
export function reportRows(flight,catalog) {
 const stops=flight?.stops??[];
 const active=stops.findIndex(row=>row.href===flight.trailCursor);
 const rows=[];
 for(const row of stops.slice(0,active<0?0:active+1)){
  if(row.kind!=='planet')continue;
  const route=parseHash(row.href);
  const found=locate(catalog,route.id,route.person,route.branch);
  const p=found?.person;
  if(!p||!publicSource(p))continue;
  const node=experienceFor(p,found.item,found.branch);
  const recorded=row.transition;
  const carry=recorded?carryFor(catalog,found.item,recorded.via,recorded.from,route.person):null;
  rows.push({title:found.item.title,author:p.author,href:row.href,source:publicSource(p),provenance:node?.provenance,
   start:node?.start?.description??'',outcome:node?.end?.description??'',check:node?.suggestedQuestion??'',kind:node?.kind??'',
   transition:carry?{kind:carry.edge.kind,reason:carry.edge.reason,source:carry.source,fromQuote:carry.origin.end.evidence,toQuote:carry.edge.target.start.evidence}:null});
 }
 return rows.slice(-24);
}
const savedKey='zhitu-path-comparison-v1';
export function readPathSnapshot(storage=globalThis.sessionStorage) {
 try{
  const d=JSON.parse(storage?.getItem(savedKey)??'null');
  return Array.isArray(d)?d.slice(0,24).filter(x=>/^#\/(?:network|w|answers)\//.test(x?.href)&&sourceRef(x.source)?.id):[];
 }catch{return [];}
}
export function savePathSnapshot(rows,storage=globalThis.sessionStorage) {
 try {if(rows.length){storage.setItem(savedKey,JSON.stringify(rows.slice(0,24)));return true;}}catch{}
 return false;
}
export function clearPathSnapshot(storage=globalThis.sessionStorage) {
 try {storage.removeItem(savedKey);}catch{}
}
export function pathDifference(a,b) {
 let shared=0;
 while(shared<a.length&&shared<b.length&&a[shared].href===b[shared].href)shared++;
 return {shared,left:a.slice(shared),right:b.slice(shared)};
}
