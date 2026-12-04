import { esc, kanshanImg } from './common.js';
import { questionLink } from '../router.js';
import { branchMeta, heroAttractorSvg } from './divergence.js';

const CATEGORIES = [
  { id: 'all', label: '全部', match: () => true },
  { id: 'study', label: '升学深造', match: q => ['study-domestic-vs-abroad', 'work-vs-postgrad-retry', 'college-major'].includes(q.id) },
  { id: 'career', label: '职场与体制', match: q => ['bigtech-vs-civil-service', 'pivot-vs-stay-deep'].includes(q.id) },
  { id: 'life', label: '城市与生活', match: q => ['city-choice', 'roommate-friends', 'high-school-love'].includes(q.id) }
];

const QUICK_CUSTOM = [
  '去互联网大厂拼搏还是考公进体制',
  '毕业后先找工作还是继续考研'
];

export function plazaView(questions, activeTab = 'all') {
  const currentTab = CATEGORIES.find(c => c.id === activeTab) ?? CATEGORIES[0];
  const filtered = questions.filter(currentTab.match);
  const showLead = currentTab.id === 'all' && filtered[0];
  const lead = showLead ? filtered[0] : null;
  const list = showLead ? filtered.slice(1) : filtered;

  const totalNarrators = questions.reduce((sum, q) => sum + q.routes.reduce((s, r) => s + r.narrators.length, 0), 0);
  const totalScenes = questions.reduce((sum, q) => sum + q.routes.reduce((s, r) => s + r.narrators.reduce((sc, n) => sc + n.scenes.length, 0), 0), 0);

  const tabsHtml = CATEGORIES.map(cat => {
    const count = questions.filter(cat.match).length;
    return `<button type="button" class="feed-tab" data-action="filter-tab" data-value="${cat.id}" aria-pressed="${cat.id === currentTab.id ? 'true' : 'false'}">${cat.label}<span class="feed-tab-count">${count}</span></button>`;
  }).join('');

  const leadHtml = lead ? (() => {
    const leadNarrators = lead.routes.reduce((sum, r) => sum + r.narrators.length, 0);
    const leadScenes = lead.routes.reduce((sum, r) => sum + r.narrators.reduce((s, n) => s + n.scenes.length, 0), 0);
    return `<article class="feed-lead">
      <span class="feed-kicker">精选主章 · ${esc(lead.tag.replace(/^主章\s*·\s*/, ''))}</span>
      <h1><a href="${questionLink(lead.id)}">${esc(lead.title)}</a></h1>
      <p class="feed-premise">${esc(lead.premise)}</p>
      <div class="lead-diagram">${heroAttractorSvg(lead)}</div>
      <div class="branch-entry-row">${lead.routes.map((route, i) => {
        const meta = branchMeta(i);
        return `<button type="button" class="branch-quick branch-quick--${meta.tone}" data-action="quick-enter" data-question="${esc(lead.id)}" data-route="${esc(route.id)}">
          <span class="branch-quick-top">
            <span class="branch-quick-tag">${meta.symbol} · 直接进入</span>
            <span>${route.narrators.length} 位亲历者</span>
          </span>
          <span class="branch-quick-title">${esc(route.actionLabel)}</span>
          <span class="branch-quick-authors">${route.narrators.map(p => esc(p.author)).join('、')}</span>
        </button>`;
      }).join('')}</div>
      <div class="lead-foot">
        <span class="lead-meta">${leadNarrators} 位知乎亲历者 · ${leadScenes} 幕真实轨迹 · 逐句可核验</span>
        <a class="rail-link" href="${questionLink(lead.id)}">不确定选哪条？让刘看山帮我对比 →</a>
      </div>
    </article>`;
  })() : '';

  const listHtml = list.map(q => {
    const count = q.routes.reduce((sum, r) => sum + r.narrators.length, 0);
    const sceneCount = q.routes.reduce((sum, r) => sum + r.narrators.reduce((s, n) => s + n.scenes.length, 0), 0);
    return `<article class="feed-item">
      <div class="feed-item-head">
        <span class="feed-tag">${esc(q.tag)}</span>
        <span class="feed-stat">${count} 位亲历者 · ${sceneCount} 幕</span>
      </div>
      <a class="feed-item-title" href="${questionLink(q.id)}">${esc(q.title)}</a>
      <p class="feed-item-premise">${esc(q.premise)}</p>
      <div class="feed-item-actions">
        ${q.routes.map((route, i) => {
          const meta = branchMeta(i);
          return `<button type="button" class="route-chip route-chip--${meta.tone}" data-action="quick-enter" data-question="${esc(q.id)}" data-route="${esc(route.id)}">${esc(route.name)} (${route.narrators.length}人)</button>`;
        }).join('')}
        <a class="feed-fork-link" href="${questionLink(q.id)}">先看岔路口 →</a>
      </div>
    </article>`;
  }).join('');

  return `<div class="zhihu-grid">
    <section class="zhihu-main">
      <div class="feed-panel">
        <div class="feed-tabs" role="tablist" aria-label="世界线分类">${tabsHtml}</div>
        ${leadHtml}
        <div class="feed-list">${listHtml}</div>
      </div>
      <footer>
        <span>回到未来 · 知乎黑客松 S3</span>
        <div class="footer-links">
          <a href="#/custom">我的专属世界线</a>
          <a href="#/audit">AI 溯源工坊</a>
        </div>
      </footer>
    </section>

    <aside class="zhihu-rail" aria-label="侧边工具栏">
      <div class="rail-card">
        <div class="kanshan-rail-head">
          <div class="kanshan-avatar">${kanshanImg('greet', '刘看山')}</div>
          <div>
            <div><span class="kanshan-name">刘看山</span><span class="kanshan-role">AI 助手</span></div>
            <p class="kanshan-desc">有自己的两难选择？我帮你实时检索知乎亲历，生成专属世界线。</p>
          </div>
        </div>
        <div class="rail-prompts">
          ${QUICK_CUSTOM.map(text => `<button type="button" class="rail-prompt-btn" data-action="quick-custom" data-value="${esc(text)}">试试：${esc(text)}</button>`).join('')}
        </div>
        <a class="primary btn-block" href="#/custom">生成我的专属世界线</a>
      </div>

      <div class="rail-card">
        <div class="rail-title"><span>真实亲历档案</span><span class="rail-sub">逐句溯源</span></div>
        <div class="trust-stats">
          <div><strong>${questions.length}</strong><span>人生议题</span></div>
          <div><strong>${totalNarrators}</strong><span>知乎亲历者</span></div>
          <div><strong>${totalScenes}</strong><span>真实分幕</span></div>
        </div>
        <p class="rail-note">每一幕都严格区分「亲历 / 建议 / 设想」，附带中文原句依据与知乎原回答外链。</p>
        <a class="rail-link" href="#/audit">进入 AI 溯源工坊核验流程 →</a>
      </div>
    </aside>
  </div>`;
}
