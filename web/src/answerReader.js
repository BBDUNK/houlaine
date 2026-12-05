import {esc,sourceLink} from './views/common.js';
import {sourceRef} from '../../shared/ask-schema.mjs';

const n=new Intl.NumberFormat('zh-CN');
const countOf=value=>Number.isSafeInteger(value)&&value>=0?value:null;
export const voteLabel=value=>countOf(value)===null?'赞同数暂缺':n.format(value)+' 赞同';
const analyses=new Map(), originals=new Map();
const ensureMemo=(map,key,load)=>{
 if(!map.has(key)){
  if(map.size>=100)map.delete(map.keys().next().value);
  map.set(key,load().catch(error=>{map.delete(key);throw error;}));
 }
 return map.get(key);
};
export function answerReader({url,hint,author,excerpt,count,guide,guideLabel='AI 整理',quiet=false}) {
 const ref=sourceRef(url);
 const exact=ref?.id;
 const label=ref?.qid?'阅读知乎原答全文':'阅读知乎原文全文';
 const withheld=['2112550755710269093','2111811602169193812'].includes(ref?.qid);
 const quote=withheld?'':Array.from(excerpt??'').slice(0,24).join('');
 return `<section class="answer-reader" data-source="${esc(exact?ref.url:'')}" data-hint="${esc(hint)}" data-author="${esc(author)}" data-quiet="${quiet}" data-known-votes="${countOf(count)!==null}">
   ${guide?.length?`<div class="answer-guide">${guide.map(p=>`<p class="story-text">${esc(p)}</p>`).join('')}
      ${!quiet&&quote?`<details class="compact-evidence"><summary>原文依据</summary><blockquote>${esc(quote)}…</blockquote></details>`:''}
      ${quiet?'':`<div class="compact-sources"><span>${esc(guideLabel)}</span>${sourceLink(ref?.url,label)}</div>`}</div>`:''}
   <div class="answer-original"${guide?.length?' hidden':''}>
    ${exact?`<blockquote class="answer-original-quote"${quote?'':' hidden'}>${esc(quote)}${quote?'…':''}</blockquote>
    <p class="answer-original-note">${quote?'原帖摘录 · 非全文':'在知乎查看完整原帖'}</p>${quiet?'':sourceLink(ref.url,label)}`:'<p class="answer-original-note">暂未取得可核实的原帖。</p>'}
   </div>
   <div class="answer-analysis" hidden></div>
   ${exact&&!withheld?'<button type="button" class="secondary answer-mode">AI 分析</button>':''}
   <p class="answer-feedback" role="status" aria-live="polite" hidden></p>
 </section>`;
}
async function request(path,panel){
 const {source,hint,author}=panel.dataset;
 const response=await fetch('/api/answer/'+path,{
  method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(62000),
  body:JSON.stringify({source,hint,author})
 });
 const payload=await response.json().catch(()=>null);
 if(!response.ok||!payload)throw Error(payload?.error??'当前预览暂时无法查知乎。');
 return payload;
}
function patchVotes(panel,voteUpCount){
 if(countOf(voteUpCount)===null)return;
 const display=panel.closest('.compact-answer,.dot-answer')?.querySelector('.answer-vote-label');
 if(display)display.textContent=voteLabel(voteUpCount);
 panel.dataset.knownVotes='true';
}
function patchExcerpt(panel,excerpt) {
 const quote=panel.querySelector('.answer-original-quote');
 if(quote?.hidden && excerpt){
  quote.textContent=excerpt+'…';quote.hidden=false;
  panel.querySelector('.answer-original-note').textContent='原帖摘录 · 非全文';
 }
}
function loadOriginal(panel){
 const url=panel.dataset.source;
 if(!url || panel.dataset.originalLoaded || panel.dataset.knownVotes==='true')return;
 panel.dataset.originalLoaded='true';
 ensureMemo(originals,url,()=>request('original',panel)).then(result=>{
  patchVotes(panel,result.voteUpCount);
  patchExcerpt(panel,result.excerpt);
 }).catch(()=>{delete panel.dataset.originalLoaded;});
}
export function loadOpenedAnswers(root){
 if(root.dataset.deferReaderFetch==='true')return;
 for(const panel of root.querySelectorAll('.compact-answer[open] .answer-reader,.dot-answer.is-open .answer-reader')){
  const card=panel.closest('.compact-answer,.dot-answer');
  if(card)loadOriginal(panel);
 }
}
function switchReader(button,panel,ai){
 const guide=panel.querySelector('.answer-guide');if(guide)guide.hidden=true;
 panel.querySelector('.answer-original').hidden=ai;
 panel.querySelector('.answer-analysis').hidden=!ai;
 panel.dataset.mode=ai?'ai':'original';
 button.textContent=ai?'看原帖':'看 AI 分析';
}
export function bindAnswerReaders(root){
 root.addEventListener('toggle',event=>{
  if(root.dataset.deferReaderFetch!=='true'&&event.target.matches?.('.compact-answer[open]')){
   const panel=event.target.querySelector('.answer-reader');
   if(panel)loadOriginal(panel);
  }
 },true);
 root.addEventListener('click',async event=>{
  const button=event.target.closest('.answer-mode');
  if(!button||button.disabled)return;
  const panel=button.closest('.answer-reader');
  const feedback=panel.querySelector('.answer-feedback');
  const output=panel.querySelector('.answer-analysis');
  feedback.hidden=true;
  if(panel.dataset.generated){switchReader(button,panel,panel.dataset.mode!=='ai');return;}
  button.disabled=true;
  button.textContent='分析中…';
  feedback.textContent='正在查这篇原帖并生成分析…';
  feedback.hidden=false;
  try{
   const result=await ensureMemo(analyses,panel.dataset.source,()=>request('analyze',panel));
   if(!Array.isArray(result.paragraphs)||!result.comment)throw Error('知乎未返回可用的分析。');
   output.innerHTML=`<p class="answer-original-note">AI 分析 · 基于知乎可取得的原帖材料</p>
     ${result.paragraphs.map(p=>`<p class="story-text">${esc(p)}</p>`).join('')}
     ${panel.dataset.quiet!=='true'&&result.evidence?`<details class="compact-evidence"><summary>原文依据</summary><blockquote>${esc(result.evidence)}</blockquote></details>`:''}
     <p class="answer-comment"><strong>AI 短评</strong> ${esc(result.comment)}</p>`;
   panel.dataset.generated='true';
   patchVotes(panel,result.voteUpCount);
   patchExcerpt(panel,result.evidence);
   switchReader(button,panel,true);
   feedback.hidden=true;
  }catch(error){
   button.textContent='重试 AI 分析';
   feedback.textContent=error.name==='TimeoutError'?'AI 分析超时，原帖仍可阅读。':String(error.message).slice(0,160);
  }finally{button.disabled=false;}
 });
}
