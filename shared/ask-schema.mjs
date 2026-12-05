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
const short = (value,min,max) => {
 if(typeof value!=='string')return null;
 const text=value.trim().replace(/\s+/g,' ');
 return text.length>=min&&text.length<=max&&/[\p{Script=Han}]/u.test(text)&&!/[<>\u0000-\u001f]|https?:\/\//i.test(text)?text:null;
};
// The import service verifies this evidence against the actual upstream excerpt before persistence.
export function cleanAnswerJourney(value) {
 const start=short(value?.start,6,84),choice=short(value?.choice,6,84),end=short(value?.end,6,96);
 const nextQuestion=short(value?.nextQuestion,8,105),evidence=short(value?.evidence,8,20);
 if(!start||!choice||!end||!nextQuestion||!evidence||!/[？?]$/.test(nextQuestion))return null;
 if(new Set([start,choice,end]).size!==3)return null;
 const kind=value?.kind;
 if(kind!==undefined&&kind!=='outcome'&&kind!=='constraint')return null;
 const startEvidence=short(value?.startEvidence,8,20);
 return {start,choice,end,nextQuestion,evidence,...(kind?{kind}:{}),...(startEvidence?{startEvidence}:{})};
}
export function sampleFromPayload(value) {
 const src=sourceRef(value?.sourceUrl);
 const expected=src?.qid&&!src.id?'live-'+src.qid:src?.id&&!src.qid?'live-article-'+src.id:null;
 if(!expected || value.id!==expected || typeof value.title!=='string' || !value.title.trim())return null;
 const seen=new Set();
 const answers=(Array.isArray(value.answers)?value.answers:[]).slice(0,6).flatMap(row=>{
  const ref=sourceRef(row?.url);
  if(!ref?.id || (src.qid ? ref.qid!==src.qid : ref.url!==src.url) || seen.has(ref.id) || typeof row?.summary!=='string' || row.summary.trim().length<20)return [];
  const journey=cleanAnswerJourney(row.journey);
  seen.add(ref.id);return [{...(journey?{journey}:{}),id:ref.id,url:ref.url,title:typeof row.title==='string'?row.title.slice(0,75):'',author:typeof row.author==='string'?row.author.slice(0,50):'知乎答主',
   summary:row.summary.trim().slice(0,2200),
   evidence:typeof row.evidence==='string'?row.evidence.slice(0,36):undefined,
   voteUpCount:Number.isSafeInteger(row.voteUpCount)&&row.voteUpCount>=0?row.voteUpCount:undefined}];
 });
 if(!answers.length)return null;
 const fetchedAt=typeof value.fetchedAt==='string'&&Number.isFinite(Date.parse(value.fetchedAt))?new Date(value.fetchedAt).toISOString():undefined;
 return {id:value.id,title:value.title.trim().slice(0,160),sourceUrl:src.url,answers,...(fetchedAt?{fetchedAt}:{})};
}
