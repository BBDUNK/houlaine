export function sourceRef(value) {
 try{
  const u=new URL(value);
  if(u.username || u.password) return null;
  if(u.origin==='https://www.zhihu.com'){
   let m=/^\/question\/(\d+)(?:\/answer\/(\d+))?\/?$/.exec(u.pathname);
   if(m){const questionUrl=u.origin+'/question/'+m[1];return {url:m[2]?questionUrl+'/answer/'+m[2]:questionUrl,qid:m[1],id:m[2],questionUrl};}
  }
  if(u.origin==='https://zhuanlan.zhihu.com'){
   let m=/^\/p\/(\d+)\/?$/.exec(u.pathname);
   if(m)return {url:u.origin+'/p/'+m[1],id:m[1]};
  }
 }catch{}
 return null;
}
export function sampleFromPayload(value) {
 const src=sourceRef(value?.sourceUrl);
 const expected=src?.qid&&!src.id?'live-'+src.qid:src?.id&&!src.qid?'live-article-'+src.id:null;
 if(!expected || value.id!==expected || typeof value.title!=='string' || !value.title.trim())return null;
 const seen=new Set();
 const answers=(Array.isArray(value.answers)?value.answers:[]).slice(0,6).flatMap(row=>{
  const ref=sourceRef(row?.url);
  if(!ref?.id || (src.qid ? ref.qid!==src.qid : ref.url!==src.url) || seen.has(ref.id) || typeof row?.summary!=='string' || row.summary.trim().length<20)return [];
  seen.add(ref.id);return [{id:ref.id,url:ref.url,title:typeof row.title==='string'?row.title.slice(0,75):'',author:typeof row.author==='string'?row.author.slice(0,50):'知乎答主',
   summary:row.summary.trim().slice(0,2200),
   evidence:typeof row.evidence==='string'?row.evidence.slice(0,36):undefined,
   voteUpCount:Number.isSafeInteger(row.voteUpCount)&&row.voteUpCount>=0?row.voteUpCount:undefined}];
 });
 if(!answers.length)return null;
 return {id:value.id,title:value.title.trim().slice(0,160),sourceUrl:src.url,answers};
}
