import {atlasCoverageLabel} from '../atlasJourney.js';
import {productName} from '../brand.js';
import {esc} from './common.js';

export function atlasActions() {
 return `<div class="atlas-actions"><button class="atlas-generate" type="button" data-action="generate-atlas">结束探索，生成海报</button></div>`;
}

export function atlasDialog(atlas) {
 const nodes=atlas.nodes.map(node=>`<li><span class="atlas-kind atlas-kind--${node.kind}">${node.kind==='galaxy'?'星系':'星球'}</span><span>${esc(node.title)}</span></li>`).join('');
 return `<div class="atlas-dialog-inner">
  <header class="atlas-dialog-head">
   <div><p class="atlas-kicker">${esc(productName)} · 航行记录</p><h2 id="atlas-title">你的探索海报</h2></div>
   <button type="button" class="secondary" data-atlas-close autofocus>关闭</button>
  </header>
  <div class="atlas-summary" aria-label="探索数据"><strong>本次探索走过了 <b>${atlas.lightYears}</b> 光年</strong><span>${esc(atlasCoverageLabel(atlas))}</span></div>
  <p class="atlas-explain">已探索 ${atlas.explored} 个不同问题${atlas.total ? `，站内共 ${atlas.total} 个可读星系` : ''}。光年是旅程里程，跨题和造访星球都会累积。</p>
  <p class="atlas-status" role="status">${nodes?'正在生成海报…':'还没有走过星系，读完一个回答后就能生成海报。'}</p>
  <p class="atlas-scroll-hint" id="atlas-scroll-hint" hidden>滚轮、滑动或上下键可查看完整海报</p>
  <div class="atlas-art" role="region" aria-label="海报预览" aria-describedby="atlas-scroll-hint" hidden><img alt="刘看山陪你走过的星系和星球，依照探索顺序排列"></div>
  <div class="atlas-dialog-actions">
   <a class="primary atlas-download" download="${esc(productName)}-探索海报.png" hidden>下载 PNG 海报</a>
   <a class="atlas-start-over" href="#/">开始新的探索！</a>
  </div>
  ${nodes?`<details class="atlas-route"><summary>查看本次航线文字版</summary><ol>${nodes}</ol></details>`:''}
 </div>`;
}
