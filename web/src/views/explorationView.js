import {esc, sourceLink} from './common.js';
import {publicSource,pathDifference} from '../exploration.js';
import {stepControls} from './stepControls.js';

export function stateSummary(person,ctx) {
 const url=publicSource(person);
 if(!ctx||!url)return '';
 return `<aside class="exploration-state" aria-label="这段经历的起点和后来">
   <dl><div><dt>起点</dt><dd>${esc(ctx.start)}</dd></div><div><dt>选择</dt><dd>${esc(ctx.choice)}</dd></div><div><dt>${ctx.kind==='outcome'?'后来':'取舍'}</dt><dd>${esc(ctx.end)}</dd></div></dl>
   <details><summary>查看依据</summary>${ctx.quote?`<blockquote>${esc(ctx.quote)}</blockquote>`:''}${sourceLink(url,'查看知乎原帖')}</details>
 </aside>`;
}
export function whyThisFollows(carry) {
 if(!carry)return '';
 return `<aside class="exploration-carry"><strong>${carry.edge.kind==='state'?'接过来的处境':'从上一题延伸'}</strong>
  <p>${esc(carry.state?.end??carry.edge.reason)}</p>${sourceLink(carry.source,'看 '+carry.person.author+' 的原帖')}</aside>`;
}
const list=rows=>rows.length?`<ol class="exploration-history">${rows.map(row=>`<li><a href="${esc(row.href)}">${esc(row.title)}</a><strong>${esc(row.author)}</strong>${row.outcome?`<p>${esc(row.outcome)}</p>`:''}${sourceLink(row.source,'知乎原帖')}</li>`).join('')}</ol>`:'<p>这条路径还没有更多答主。</p>';
export function explorationReport(rows,saved,nav){
 const delta=pathDifference(saved,rows);
 const checks=[...new Set(rows.map(x=>x.check).filter(Boolean))].slice(-3);
 return `<section class="exploration-report">
  ${stepControls(nav,'#/')}
  <header class="page-head"><h1>我的探索报告</h1><p>${rows.length? '已读 '+new Set(rows.map(r=>r.title)).size+' 个问题、'+rows.length+' 篇有出处的回答。':'先读一位答主，再从下一题页面打开报告。'}</p></header>
  <section class="surface exploration-report-card"><h2>我走过的路径</h2>${list(rows)}
   ${rows.length?`<button class="text-button" data-action="report-copy" type="button">复制报告</button><button class="secondary" data-action="report-save" type="button">${saved.length?'用当前路径替换对照':'保存为对照路径'}</button>`:''}</section>
  ${saved.length?`<section class="surface exploration-report-card"><h2>换一种选择，后来有什么不同？</h2>
   <p>${delta.shared?'前 '+delta.shared+' 篇相同。':'两条路径来自不同的起点或答主。'}</p>
   <div class="exploration-compare"><div><h3>上次保存</h3>${list(delta.left)}</div><div><h3>这一次</h3>${list(delta.right)}</div></div>
   <button type="button" class="text-button" data-action="report-clear">清除对照</button></section>`:''}
  ${checks.length?`<section class="surface exploration-report-card"><h2>下一步值得核对的问题</h2><ul>${checks.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>
   <p>问题来自已读回答中的处境或取舍，不是对你的预测。</p></section>`:''}
 </section>`;
}
