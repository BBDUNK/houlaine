import {esc,sourceLink} from './views/common.js';
import {sourceRef} from '../../shared/ask-schema.mjs';

const n=new Intl.NumberFormat('zh-CN');
const countOf=value=>Number.isSafeInteger(value)&&value>=0?value:null;
export const voteLabel=value=>countOf(value)===null?'赞同数暂缺':n.format(value)+' 赞同';
const originals=new Map();
const ensureMemo=(map,key,load)=>{
 if(!map.has(key)){
  if(map.size>=100)map.delete(map.keys().next().value);
  map.set(key,load().catch(error=>{map.delete(key);throw error;}));
 }
 return map.get(key);
};
export function answerReader({url,hint,author,excerpt,count,guide,guideLabel='AI 整理'}) {
 const ref=sourceRef(url);
 const exact=ref?.id;
 const label=ref?.qid?'阅读知乎原答全文':'阅读知乎原文全文';
 const withheld=['2112550755710269093','2111811602169193812'].includes(ref?.qid);
 const quote=withheld?'':Array.from(excerpt??'').slice(0,24).join('');
 return `<section class="answer-reader" data-source="${esc(exact?ref.url:'')}" data-hint="${esc(hint)}" data-author="${esc(author)}" data-known-votes="${countOf(count)!==null}">
   ${guide?.length ? `<div class="answer-guide">
     ${guide.map(p=>`<p class="story-text">${esc(p)}</p>`).join('')}
     ${quote ? `<details class="compact-evidence"><summary>原文依据</summary><blockquote>${esc(quote)}…</blockquote></details>` : ''}
   </div>` : exact ? `<blockquote class="answer-original-quote"${quote?'':' hidden'}>${esc(quote)}${quote?'…':''}</blockquote>
     <p class="answer-original-note"${quote?'':' hidden'}>原帖摘录</p>` : ''}
   ${exact ? `<div class="compact-sources">${guide?.length ? `<span>${esc(guideLabel)}</span>` : ''}${sourceLink(ref.url,label)}</div>`
     : '<p class="answer-original-note">暂未取得可核实的原帖。</p>'}
 </section>`;
}
async function requestOriginal(panel){
 const {source,hint,author}=panel.dataset;
 const response=await fetch('/api/answer/original',{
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
  panel.querySelector('.answer-original-note').hidden=false;
 }
}
function loadOriginal(panel){
 const url=panel.dataset.source;
 if(!url || panel.dataset.originalLoaded || (panel.dataset.knownVotes==='true' && !panel.querySelector('.answer-original-quote')?.hidden))return;
 panel.dataset.originalLoaded='true';
 ensureMemo(originals,url,()=>requestOriginal(panel)).then(result=>{
  patchVotes(panel,result.voteUpCount);
  patchExcerpt(panel,result.excerpt);
 }).catch(()=>{delete panel.dataset.originalLoaded;});
}
export function loadOpenedAnswers(root){
 for(const panel of root.querySelectorAll('.compact-answer[open] .answer-reader,.dot-answer.is-open .answer-reader')){
  const card=panel.closest('.compact-answer,.dot-answer');
  if(card)loadOriginal(panel);
 }
}
export function bindAnswerReaders(root){
 root.addEventListener('toggle',event=>{
  if(event.target.matches?.('.compact-answer[open]')){
   const panel=event.target.querySelector('.answer-reader');
   if(panel)loadOriginal(panel);
  }
 },true);
}
