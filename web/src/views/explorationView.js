import {esc, sourceLink} from './common.js';
import {choicesFrom,continuationLink,publicSource,pathDifference} from '../exploration.js';
import {stepControls} from './stepControls.js';

export function stateSummary(person,ctx) {
 const url=publicSource(person);
 if(!ctx||!url)return '';
 const fields=[['起点',ctx.start],['选择',ctx.choice],[ctx.kind==='outcome'?'后来':ctx.kind==='advice'?'建议':'取舍',ctx.end]].filter(([,value])=>value);
 return `<aside class="exploration-state" aria-label="这段经历的起点和后来">
  <dl>${fields.map(([key,value])=>`<div><dt>${key}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
  <details><summary>查看依据</summary>${[...new Set([ctx.startQuote,ctx.endQuote,ctx.quote].filter(Boolean))].map(q=>`<blockquote>${esc(q)}</blockquote>`).join('')}${sourceLink(url,'查看知乎原帖')}</details></aside>`;
}
export function evidencePair(edge) {
 return `<div class="exploration-option-reason"><strong>${edge.kind==='state_match'?'处境接续':'相关取舍'}</strong> <span>${edge.target.provenance==='live'?'知乎实时检索':'已有精选'}</span>
 <p>${esc(edge.reason)}</p><details><summary>看两端的原文依据</summary>
  <p>上篇：${sourceLink(edge.origin.source,edge.origin.author??'原帖')}「${esc(edge.origin.end.evidence)}」</p>
  <p>下篇：${sourceLink(edge.target.source,edge.target.author??'原帖')}「${esc(edge.target.start.evidence)}」</p></details></div>`;
}
export function nextEvidenceCards(edges){
 if(!edges.length)return '<p class="compact-no-next">已有材料还不能支撑下一站。你可以去知乎继续找，或换一个答主。</p>';
 return `<ul class="exploration-choices" aria-label="有依据的下一问题">${edges.map(edge=>`<li class="exploration-option">
 <a class="exploration-option-link" href="${esc(edge.href)}" data-evidence-next data-journey-stop="${esc(edge.id)}"><span class="evidence-gate" aria-hidden="true"><i></i><i></i></span><strong>${esc(edge.title)}</strong><span aria-hidden="true">›</span></a>
 ${evidencePair(edge)}</li>`).join('')}</ul>`;
}
export function whyThisFollows(carry) {
 if(!carry)return '';
 return `<aside class="exploration-carry"><strong>${carry.edge.kind==='state_match'?'接过来的处境':'从上一题延伸：相关取舍'}</strong>
  <p>${esc(carry.origin.end.description)}</p>${evidencePair(carry.edge)}</aside>`;
}
export function continuationView(item,branch,person,state,options={}){
 const edges=choicesFrom(item,person,options.catalog??[],options.visited??[]);
 const suggested=state?.nextQuestion;
 const search=continuationLink(item,person,branch.id,suggested);
 return `<section class="compact-topic compact-chooser">
   ${stepControls(options.nav,options.readerHref)}
   <header class="page-head"><p class="visual-kicker">下一站 · 知识接续</p><h1>从这篇回答，继续探索</h1><p>下一站由两篇知乎材料的依据连接，不是对你未来的预测。</p></header>
   ${stateSummary(person,state)}
   ${nextEvidenceCards(edges)}
   <div class="compact-return button-row">
    <a class="secondary" href="${esc(options.backHref)}">返回上一个问题</a>
    <a class="text-button" href="${esc(search)}"${suggested?' data-live-transition':''}>${state?.end?'去知乎找相近处境':'自己写下一个问题'}</a>
    <a class="text-button" href="#/report">生成探索报告</a>
   </div>
 </section>`;
}
const list=(rows,tag='visited')=>rows.length?`<ol class="exploration-history">${rows.map((row,i)=>`<li id="${tag}-${i}" tabindex="-1"><a href="${esc(row.href)}">${esc(row.title)}</a><strong>${esc(row.author)}</strong>${row.outcome?`<p>${row.kind==='outcome'?'后来：':'取舍：'}${esc(row.outcome)}</p>`:''}
 ${row.transition?`<p><strong>为何接到这里：</strong>${esc(row.transition.reason)}</p><p>「${esc(row.transition.fromQuote)}」 → 「${esc(row.transition.toQuote)}」 ${sourceLink(row.transition.source,'上一答依据')}</p>`:''}${sourceLink(row.source,'知乎原帖')}${row.provenance?`<small> · ${row.provenance==='live'?'实时检索':'已有精选'}</small>`:''}${tag==='other'?'':` <button type="button" class="text-button report-where" data-action="report-where" data-value="${tag}-${i}">在星图中定位</button>`}</li>`).join('')}</ol>`:'<p>这条路径还没有更多答主。</p>';
export function journeyIndex(rows,saved=[]) {
 if(!rows.length&&!saved.length)return '';
 const line=(items,tag)=>items.map((row,i)=>`<li><button type="button" data-action="report-node" data-value="${tag}-${i}" aria-label="${esc((i+1)+' · '+row.title+' · '+row.author)}"><span class="report-node-dot" aria-hidden="true">${i+1}</span><span>${esc(row.author)}</span></button></li>`).join('');
 return `<details class="report-index" open><summary>我的已访星图 <span aria-hidden="true">⌄</span></summary>
 <div class="report-index-lanes">${rows.length?`<p>当前路径</p><ol>${line(rows,'visited')}</ol>`:''}
 ${saved.length?`<p>已保存的另一条路径</p><ol class="report-index-saved">${line(saved,'saved')}</ol>`:''}</div></details>`;
}
export function explorationReport(rows,saved,nav){
 const delta=pathDifference(saved,rows);
 const checks=[...new Set(rows.map(x=>x.check).filter(Boolean))].slice(-3);
 return `<section class="exploration-report">
  ${stepControls(nav,'#/')}
  <header class="page-head"><h1>我的探索报告</h1><p>${rows.length? '已读 '+new Set(rows.map(r=>r.title)).size+' 个问题、'+rows.length+' 篇有出处的回答。':'先读一位答主，再从下一题页面打开报告。'}</p></header>
  <div class="report-layout">${journeyIndex(rows,saved)}<div class="report-content"><section class="surface exploration-report-card"><h2>我走过的路径</h2>${list(rows)}
   ${rows.length?`<button class="text-button" data-action="report-copy" type="button">复制报告</button><button class="secondary" data-action="report-save" type="button">${saved.length?'用当前路径替换对照':'保存为对照路径'}</button>`:''}</section>
  ${saved.length?`<section class="surface exploration-report-card"><h2>换一种选择，后来有什么不同？</h2>
   <p>${delta.shared?'前 '+delta.shared+' 篇相同。':'两条路径来自不同的起点或答主。'}</p>
   <div class="exploration-compare"><div><h3>上次保存</h3>${list(saved,'saved')}</div><div><h3>这一次</h3>${list(delta.right,'other')}</div></div>
   <button type="button" class="text-button" data-action="report-clear">清除对照</button></section>`:''}
  ${checks.length?`<section class="surface exploration-report-card"><h2>还没有回答的问题</h2><ul>${checks.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>
   <p>问题来自已读回答中的处境或取舍，不是对你的预测。</p></section>`:''}
 </div></div></section>`;
}
