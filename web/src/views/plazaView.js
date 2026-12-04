import { esc, kanshanImg } from './common.js';
import { orbitLink, questionLink } from '../router.js';
import { branchMeta } from './divergence.js';
import { planetFor, planetVisual } from '../planets.js';
import { categories, formats, genders } from '../discovery.js';
import { discoveryCard } from './discoveryCards.js';
import { eligibleBranches, matchesGender } from '../galaxy.js';

const QUICK_CUSTOM = [
  '去互联网大厂拼搏还是考公进体制',
  '毕业后先找工作还是继续考研'
];

function leadCard(lead) {
    const leadNarrators = lead.routes.reduce((sum, r) => sum + r.narrators.length, 0);
    const leadScenes = lead.routes.reduce((sum, r) => sum + r.narrators.reduce((s, n) => s + n.scenes.length, 0), 0);
    return `<article class="feed-lead">
      <span class="feed-kicker">精选主章 · ${esc(lead.tag.replace(/^主章\s*·\s*/, ''))}</span>
      <h2><a href="${orbitLink(lead)}">${esc(lead.title)}</a></h2>
      <p class="feed-premise">${esc(lead.premise)}</p>
      <div class="branch-entry-row">${lead.routes.map((route, i) => {
        const meta = branchMeta(i);
        return `<a class="branch-quick branch-quick--${meta.tone}" href="${orbitLink(lead, route.id)}">
          <span class="branch-quick-top">
            <span class="branch-quick-tag">${meta.symbol} · 查看星系</span>
            <span>${route.narrators.length} 位亲历者</span>
          </span>
          <span class="branch-quick-title planet-choice-label">${planetVisual(planetFor(lead, route), { size: 'card' })}${esc(route.actionLabel)}</span>
          <span class="branch-quick-authors">${route.narrators.map(p => esc(p.author)).join('、')}</span>
        </a>`;
      }).join('')}</div>
      <div class="lead-foot">
        <span class="lead-meta">${leadNarrators} 位知乎亲历者 · ${leadScenes} 幕真实轨迹 · 逐句可核验</span>
        <a class="rail-link" href="${questionLink(lead.id)}">不确定选哪条？让刘看山帮我对比 →</a>
      </div>
    </article>`;
}

const select = (name, label, options, selected) => `<label>${label}
  <select name="${name}">
    <option value="">全部</option>
    ${Object.entries(options).map(([value, title]) => `<option value="${value}" ${value === selected ? 'selected' : ''}>${title}</option>`).join('')}
  </select></label>`;

export function plazaResults(catalog, filters) {
  const terms = filters.query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const results = catalog.filter(item => {
    if (filters.category && item.category !== filters.category) return false;
    if (filters.format && item.format !== filters.format) return false;
    if (filters.gender && !item.genders.includes(filters.gender)) return false;
    if (terms.length === 0) return true;
    const text = [item.title, item.premise, categories[item.category], ...eligibleBranches(item, filters.gender).flatMap(branch => [
      branch.name, ...(branch.answers ?? branch.narrators).filter(answer => matchesGender(answer, filters.gender))
        .flatMap(answer => [answer.title, answer.author, answer.summary]),
    ])].join(' ').toLocaleLowerCase();
    return terms.every(term => text.includes(term));
  });
  const [lead, ...rest] = results;
  const featureLead = lead?.format === 'story' && !terms.length && !filters.category && !filters.format && !filters.gender;
  return `<p class="result-count" role="status">找到 ${results.length} 个主题</p>
    ${featureLead ? leadCard(lead) : ''}
    ${results.length ? `<div class="feed-list">${(featureLead ? rest : results).map(item => discoveryCard(item, [], filters.gender)).join('')}</div>` :
      '<div class="empty discovery-empty"><h2>这个组合暂无内容</h2><p>试试更短的关键词，或清除一个筛选条件。</p><button type="button" class="secondary" data-action="clear-filters">清除筛选</button></div>'}`;
}

export function plazaView(catalog, filters, questions) {
  const totalNarrators = questions.reduce((sum, q) => sum + q.routes.reduce((s, r) => s + r.narrators.length, 0), 0);
  const totalScenes = questions.reduce((sum, q) => sum + q.routes.reduce((s, r) => s + r.narrators.reduce((sc, n) => sc + n.scenes.length, 0), 0), 0);
  const tabsHtml = Object.entries({ '': '全部', ...categories }).map(([id, label]) => {
    const count = id ? catalog.filter(item => item.category === id).length : catalog.length;
    return `<button type="button" class="feed-tab" data-action="filter-tab" data-value="${id}" aria-pressed="${id === filters.category}">${label}<span class="feed-tab-count">${count}</span></button>`;
  }).join('');

  return `<div class="zhihu-grid">
    <section class="zhihu-main">
      <div class="feed-panel">
        <header class="discovery-heading plaza-heading"><h1>世界线广场</h1><p>挑一个你关心的问题，看看不同的人后来怎么选。</p></header>
        <div class="feed-tabs plaza-tabs" role="group" aria-label="世界线分类">${tabsHtml}</div>
        <form id="plaza-filters" class="plaza-filters" role="search" aria-label="筛选世界线">
          <label class="plaza-query">关键词<input type="search" name="query" value="${esc(filters.query)}" placeholder="如复读、转行、异地恋"></label>
          ${select('format', '内容形式', formats, filters.format)}
          ${select('gender', '讲述者性别', genders, filters.gender)}
          <button type="button" class="text-button" data-action="clear-filters">清除</button>
        </form>
        <p class="filter-note plaza-filter-note">性别依据原作者的公开自述标注。</p>
        <section id="plaza-results" aria-label="筛选结果">${plazaResults(catalog, filters)}</section>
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
