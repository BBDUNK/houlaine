import {esc} from './common.js';
export function atlasActions({href,action,extra=''} = {}) {
 const label='返回刚才的回答继续探索';
 const resume=href ? `<a class="primary" href="${esc(href)}">${label}</a>`
  : `<button class="primary" type="button" data-action="${esc(action)}">${label}</button>`;
 return `<div class="atlas-actions" aria-label="本次探索">
  ${resume}
  <button class="secondary" type="button" data-action="generate-atlas">结束本次探索，生成知识星图</button>
  ${extra}
 </div>`;
}

export function atlasDialog(atlas) {
 const nodes=atlas.nodes.map(node=>`<li><span class="atlas-kind atlas-kind--${node.kind}">${node.kind==='galaxy'?'星系':'星球'}</span><span>${esc(node.title)}</span></li>`).join('');
 return `<div class="atlas-dialog-inner">
  <header class="atlas-dialog-head">
   <div><p class="atlas-kicker">知途 · 航行记录</p><h2 id="atlas-title">你的知识星图</h2></div>
   <button type="button" class="secondary" data-atlas-close autofocus>关闭</button>
  </header>
  <div class="atlas-summary" aria-label="探索数据"><strong>探索度 <b>${atlas.jumps}</b> 跳</strong><span>${atlas.galaxies} 个星系 · ${atlas.planets} 颗星球</span></div>
  <p class="atlas-explain">探索度按本次航线跨越的问题计算，同一题换答主不增加跳数。它不代表掌握知识的比例。</p>
  <p class="atlas-status" role="status">${nodes?'正在生成海报…':'还没有走过星系，读完一个回答后就能生成星图。'}</p>
  <div class="atlas-art" hidden><img alt="刘看山陪你走过的星系和星球，依照探索顺序排列"><a class="primary atlas-download" download="知途-知识星图.png">下载 PNG 海报</a></div>
  ${nodes?`<details class="atlas-route"><summary>查看本次航线文字版</summary><ol>${nodes}</ol></details>`:''}
  <a class="text-button atlas-start-over" href="#/">开始新的探索</a>
 </div>`;
}
