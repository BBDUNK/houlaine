import {sourceRef} from './ask-schema.mjs';

const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
const clean=value=>String(value??'').replace(/<[^>]*>/g,' ').replace(/&(?:([a-z]+)|#(\d+));/gi,(_,k,n)=>k?(entities[k]??' '):Number(n)>0&&Number(n)<65536?String.fromCharCode(Number(n)):' ').replace(/\s+/g,' ').trim();
export const sourceFamily=url=>{const r=sourceRef(url);return r?.questionUrl??r?.url??'';};
export const resultId=ref=>ref.qid?'source-'+ref.qid:'source-p-'+ref.id;
export function normalizeExploreRows(items){
 const groups=new Map(),seen=new Set();
 for(const item of Array.isArray(items)?items:[]){
  const ref=sourceRef(item?.url??item?.Url);
  const title=clean(item?.title??item?.Title).replace(/\s*[-–|]\s*知乎.*$/,'').trim().slice(0,120);
  if(!ref?.id||!title||seen.has(ref.url))continue;
  seen.add(ref.url);
  const id=resultId(ref);
  const entry=groups.get(id)??{id,title,sourceUrl:sourceFamily(ref.url),answers:[]};
  const author=clean(item?.author??item?.AuthorName).slice(0,45);
  const value=item?.votes??item?.VoteUpCount;
  // No upstream body or raw response is sent to browsers or committed.
  const excerpt=Array.from(clean(item?.excerpt??item?.Summary??item?.ContentText)).slice(0,20).join('');
  if(entry.answers.length<3)entry.answers.push({id:ref.id,url:ref.url,author,
   ...(Number.isSafeInteger(value)&&value>=0?{votes:value}:{}),...(excerpt?{excerpt}:{})});
  groups.set(id,entry);
 }
 return [...groups.values()];
}

export function asExploreCollections(groups, { live=false, guides={} }={}) {
 return (Array.isArray(groups)?groups:[]).slice(0,250).flatMap(row=>{
  const ref=sourceRef(row?.sourceUrl), title=clean(row?.title).slice(0,120);
  if(!ref||!title||row.id!==resultId(ref)||typeof row.id!=='string')return [];
  const picked=normalizeExploreRows((Array.isArray(row.answers)?row.answers:[]).slice(0,3)
   .filter(a=>sourceFamily(a?.url)===sourceFamily(ref.url)).map(a=>({...a,title})))[0]?.answers??[];
  if(!picked.length)return [];
  const topics=Array.isArray(row.topics)?row.topics.filter(v=>typeof v==='string').slice(0,5):[];
  const guideList=Array.isArray(guides[row.id])?guides[row.id].map(clean).map(p=>p.slice(0,360)).filter(Boolean).slice(0,4):[];
  const guide=guideList.length?guideList.join('\n\n'):clean(row.guide).slice(0,110);
  return [{id:row.id,title,category:row.category||'research',topics,sourceUrl:ref.url,
   readingMode:'archive', provenance:live?'live':'archive',premise:live?'知乎实时检索 · 正文请见原帖':'知乎来源索引 · 正文请见原帖',
   exploreGuide:live?'':clean(row.guide).slice(0,110),
   branches:[{id:'discussion',name:title,answers:picked.map(a=>({id:a.id,url:a.url,author:a.author||'知乎答主',
    voteUpCount:a.votes,excerpt:a.excerpt,summary:guide,title:''}))}]}];
 });
}
