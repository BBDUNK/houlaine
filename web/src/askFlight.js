import {questionText} from '../../shared/question-match.mjs';
import {branchLink} from './router.js';
import {sampleFromPayload} from '../../shared/ask-schema.mjs';
const key='zhitu-private-samples-session-v2';
const ttl=15*60*1000;
const limit=20;
export function getSamples(storage=globalThis.sessionStorage) {
 try{
  const values=JSON.parse(storage?.getItem(key)??'[]');
  return (Array.isArray(values)?values:[]).flatMap(row=>{const x=Date.now()<row.expiresAt?sampleFromPayload(row.sample):null;return x?[x]:[];}).slice(0,limit);
 }catch{return [];}
}
export function saveSample(data, storage=globalThis.sessionStorage) {
 const sample=sampleFromPayload(data);
 if(!sample)return null;
 try{const old=JSON.parse(storage?.getItem(key)??'[]');
  storage?.setItem(key,JSON.stringify([{sample,expiresAt:Date.now()+ttl},...(Array.isArray(old)?old:[]).filter(s=>s.sample?.id!==sample.id&&s.expiresAt>Date.now())].slice(0,limit)));}catch{/* Current session is still readable. */}
 return sample;
}
export function sampleAsCollection(row) {
 return {id:row.id,title:row.title,category:'research',topics:[],premise:'基于原文整理，仅在自己的「具体问题」中可见。',
  isPrivateImport:true,readingMode:'zhida',sourceUrl:row.sourceUrl,fetchedAt:row.fetchedAt,
  branches:[{id:'discussion',name:row.title,answers:row.answers}]};
}
// Zhihu documents web creation as 首页 → 提问; no stable public form URL is documented.
export const zhihuAskUrl='https://www.zhihu.com/signin?next=%2F';
export function followUpLink(context, itemId, branchId) {
 const q=new URLSearchParams();
 if(context?.trim())q.set('about',context.trim().slice(0,160));
 if(itemId)q.set('topic',itemId);
 if(branchId)q.set('branch',branchId);
 return '#/ask'+(q.size?'?'+q:'');
}

export function followUpTopic(catalog, about, topicId) {
 const title=questionText(about);
 if(!title)return null;
 const matching=catalog.filter(item=>questionText(item.title)===title && readBranches(item).length);
 return matching.find(item=>item.id===topicId)??matching[0]??null;
}
function readBranches(item) {
 return (item?.branches??[]).filter(branch=>(branch.narrators??branch.answers??[]).length);
}
export function followUpReaderLink(item, fromBranch) {
 const branches=readBranches(item);
 const branch=branches.find(row=>row.id===fromBranch)??branches[0];
 return branch?branchLink(item,branch.id):null;
}
