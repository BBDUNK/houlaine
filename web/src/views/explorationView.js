import {esc, sourceLink} from './common.js';
import {pathDifference} from '../exploration.js';
import {stepControls} from './stepControls.js';

export function readerEnd() {
 return `<footer class="reader-end" data-reader-end>
   <div class="reader-next-actions">
     <button type="button" class="primary" data-action="reader-continue">前往下一个问题</button>
     <button type="button" class="text-button" data-action="reader-stay" hidden>留在这一篇</button>
   </div>
   <p role="status" data-reader-status hidden></p>
   <ul data-reader-sources hidden></ul>
   <a class="text-button" data-reader-manual hidden>我想自己追问</a>
   <a class="text-button reader-report" href="#/report">结束旅途，生成探索报告</a>
 </footer>`;
}

export function continuationView(item,branch,person,state,options={}) {
 return `<section class="compact-topic compact-chooser">
   ${stepControls(options.nav,options.readerHref)}
   <header class="page-head"><h1>${esc(item.title)}</h1></header>
   <a class="text-button" href="${esc(options.readerHref)}">回到刚才的回答</a>
   ${readerEnd()}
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
