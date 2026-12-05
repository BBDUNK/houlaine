import {sampleFromPayload} from '../../shared/ask-schema.mjs';
const key='zhitu-private-samples-v1';
const limit=20;
export function getSamples(storage=globalThis.localStorage) {
 try{
  const values=JSON.parse(storage?.getItem(key)??'[]');
  return (Array.isArray(values)?values:[]).map(sampleFromPayload).filter(Boolean).slice(0,limit);
 }catch{return [];}
}
export function saveSample(data, storage=globalThis.localStorage) {
 const sample=sampleFromPayload(data);
 if(!sample)return null;
 try{storage?.setItem(key,JSON.stringify([sample,...getSamples(storage).filter(s=>s.id!==sample.id)].slice(0,limit)));}catch{/* Current session is still readable. */}
 return sample;
}
export function sampleAsCollection(row) {
 return {id:row.id,title:row.title,category:'research',topics:[],premise:'基于原文整理，仅在自己的「具体问题」中可见。',
  isPrivateImport:true,readingMode:'zhida',sourceUrl:row.sourceUrl,
  branches:[{id:'discussion',name:row.title,answers:row.answers}]};
}
// Zhihu documents web creation as 首页 → 提问; no stable public form URL is documented.
export const zhihuAskUrl='https://www.zhihu.com/signin?next=%2F';
export function followUpLink(context) {
 const q=new URLSearchParams();
 if(context?.trim())q.set('about',context.trim().slice(0,130));
 return '#/ask'+(q.size?'?'+q:'');
}
