import { esc, kanshanImg } from './common.js';
import { questionLink } from '../router.js';
import { branchMeta, divergenceNumber, heroAttractorSvg } from './divergence.js';

export function plazaView(questions) {
  const [lead, ...others] = questions;
  const totalNarrators = questions.reduce((sum, q) => sum + q.routes.reduce((s, r) => s + r.narrators.length, 0), 0);
  const totalScenes = questions.reduce((sum, q) => sum + q.routes.reduce((s, r) => s + r.narrators.reduce((sc, n) => sc + n.scenes.length, 0), 0), 0);
  const leadNarrators = lead.routes.reduce((sum, r) => sum + r.narrators.length, 0);
  const leadScenes = lead.routes.reduce((sum, r) => sum + r.narrators.reduce((s, n) => s + n.scenes.length, 0), 0);
  const leadTitle = esc(lead.title).replace('，', '，<wbr>');

  return `<section class="kanshan-card kanshan-card--compact" aria-label="刘看山向导提示">
    <div class="kanshan-avatar">${kanshanImg('greet', '刘看山打招呼')}</div>
    <div class="kanshan-body">
      <div class="kanshan-header">
        <span class="kanshan-name">刘看山</span>
        <span class="kanshan-role">AI 选线助手</span>
      </div>
      <p class="kanshan-reply">欢迎来到《回到未来》。我帮你把 ${totalNarrators} 位知乎过来人的 ${totalScenes} 幕真实亲历整理成了 ${questions.length} 组平行世界线——选一个人生岔路口，先去看看未来的日常。</p>
    </div>
    <div class="kanshan-cta-wrap">
      <a class="secondary secondary--alpha" href="#/custom">输入我的困惑 →</a>
    </div>
  </section>

  <section class="cover">
    <div class="cover-copy">
      <span class="eyebrow">${esc(lead.tag)}</span>
      <h1>${leadTitle}</h1>
      <p class="premise">${esc(lead.premise)}</p>
      <div class="hero-meta">
        <span>${lead.routes.length} 条平行世界线</span>
        <span>·</span>
        <span>${leadNarrators} 位知乎亲历者</span>
        <span>·</span>
        <span>${leadScenes} 幕真实记录</span>
      </div>
      <div class="hero-actions">
        <a class="primary" href="${questionLink(lead.id)}">进入升学岔路口</a>
        <a class="secondary" href="#/audit">查看 AI 溯源核验</a>
      </div>
    </div>
    <div class="lead-visual">
      <div class="attractor-frame">${heroAttractorSvg(lead)}</div>
      <div class="lead-branches">${lead.routes.map((route, i) => {
        const meta = branchMeta(i);
        return `<a class="branch-preview branch-preview--${meta.tone}" href="${questionLink(lead.id)}">
          <div class="branch-preview-head">
            <span class="branch-code">${meta.symbol}</span>
            <span>${route.narrators.length} 位亲历者</span>
          </div>
          <b>${esc(route.name)}</b>
          <p>${route.narrators.map(person => esc(person.author)).join('、')}</p>
        </a>`;
      }).join('')}</div>
    </div>
  </section>

  <section class="collection" aria-labelledby="more">
    <div class="section-head">
      <h2 id="more">更多人生岔路口</h2>
      <span class="section-sub">共 ${others.length} 组知乎真实亲历档案 · 逐句可溯源</span>
    </div>
    <div class="card-grid">${others.map(q => {
      const count = q.routes.reduce((sum, r) => sum + r.narrators.length, 0);
      const sceneCount = q.routes.reduce((sum, r) => sum + r.narrators.reduce((s, n) => s + n.scenes.length, 0), 0);
      const divA = divergenceNumber(q, 0, 0, 0);
      const [rA, rB] = q.routes;
      return `<a class="story-card" href="${questionLink(q.id)}">
        <div>
          <div class="card-top">
            <span class="card-tag">${esc(q.tag)}</span>
            <span class="card-div">世界线 ${divA}</span>
          </div>
          <h3>${esc(q.title)}</h3>
          <p>${esc(q.premise)}</p>
        </div>
        <div>
          <div class="card-branches">
            ${rA ? `<span class="branch-pill branch-pill--alpha">${esc(rA.name)}</span>` : ''}
            <span class="branch-vs">vs</span>
            ${rB ? `<span class="branch-pill branch-pill--beta">${esc(rB.name)}</span>` : ''}
          </div>
          <div class="card-foot">
            <span>${count} 位亲历者 · ${sceneCount} 幕</span>
            <span class="card-enter">进入选择 →</span>
          </div>
        </div>
      </a>`;
    }).join('')}</div>
  </section>

  <footer>
    <span class="footer-brand">回到未来 · 知乎黑客松 S3</span>
    <div class="footer-links">
      <a href="#/custom">我的专属世界线</a>
      <a href="#/audit">AI 溯源工坊</a>
    </div>
  </footer>`;
}
