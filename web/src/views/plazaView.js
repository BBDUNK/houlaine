import { esc, firstParagraph, kanshanImg } from './common.js';
import { answersLink, questionLink } from '../router.js';
import { compareJourneys } from '../comparison.js';
import { filterItems, LIFE_STAGES, stageForCollection, stageForWorldline } from '../domain/catalog.js';

const HERO_EXAMPLES = [
  '大厂拼搏和考公进体制怎么选？',
  '30岁了，要不要裸辞转行？',
  '毕业后先工作还是脱产二战考研？'
];

export function plazaDiscoveryContent(worldlines, collections, filters, collectionsReady) {
  const matchedStories = filterItems(worldlines, filters, stageForWorldline);
  const matchedCollections = collectionsReady ? filterItems(collections, filters, stageForCollection) : [];

  const storiesHtml = matchedStories.length
    ? `<div class="theater-grid">${matchedStories.map(q => {
        const peopleCount = q.routes.reduce((s, r) => s + r.narrators.length, 0);
        const sceneCount = q.routes.reduce((s, r) => s + r.narrators.reduce((sc, n) => sc + n.scenes.length, 0), 0);
        const [rA, rB] = q.routes;
        return `<a class="theater-card" href="${questionLink(q.id)}">
          <div class="theater-card-top">
            <span class="pill-tag">${esc(q.tag)}</span>
            <span class="meta-text">${peopleCount} 位亲历者 · ${sceneCount} 幕</span>
          </div>
          <h3>${esc(q.title)}</h3>
          <p class="theater-card-premise">${esc(q.premise)}</p>
          <div class="dual-pills">
            ${rA ? `<span class="route-pill route-pill--a">${esc(rA.name)} · ${rA.narrators.length}人</span>` : ''}
            <span class="vs-sep">vs</span>
            ${rB ? `<span class="route-pill route-pill--b">${esc(rB.name)} · ${rB.narrators.length}人</span>` : ''}
          </div>
          <span class="card-cta">展开平行时间轴对照 →</span>
        </a>`;
      }).join('')}</div>`
    : `<div class="empty-inline">没有匹配的深度平行剧场，可以试试下方原答索引，或在顶部直接向 AI 提问。</div>`;

  const collectionsSection = collectionsReady
    ? (matchedCollections.length
      ? `<section class="archive-section" aria-labelledby="archive-heading">
          <div class="section-header">
            <div>
              <h2 id="archive-heading">更多人生路口 · 知乎原答索引</h2>
              <p class="section-desc">收录 ${matchedCollections.length} 组延伸议题的真实知乎原答导读，点开即可左右对照浏览并直达原文。</p>
            </div>
          </div>
          <div class="collection-grid">${matchedCollections.map(col => {
            const count = col.branches.reduce((s, b) => s + b.answers.length, 0);
            return `<a class="collection-card" href="${answersLink(col.id)}">
              <div class="collection-head">
                <span class="collection-badge">知乎原答速览</span>
                <span class="meta-text">${count} 篇原答</span>
              </div>
              <h3>${esc(col.title)}</h3>
              <div class="collection-routes">
                ${col.branches.map((b, i) => `<span class="mini-route mini-route--${i % 2 === 0 ? 'a' : 'b'}">${esc(b.name)}</span>`).join('')}
              </div>
            </a>`;
          }).join('')}</div>
        </section>`
      : (matchedStories.length ? '' : `<div class="empty-inline">没有找到匹配的议题。<button type="button" class="text-button" data-action="clear-plaza">清除筛选</button></div>`))
    : `<p class="archive-loading">正在后台加载 19 组延伸知乎原答索引…</p>`;

  return `<section aria-labelledby="stories-heading">
    <div class="section-header">
      <div>
        <h2 id="stories-heading">深度平行剧场</h2>
        <p class="section-desc">每幕均由知乎真实亲历提炼，按时间轴并排对照，逐句可查原回答。</p>
      </div>
      <span class="section-count" role="status">${matchedStories.length} 组深度世界线</span>
    </div>
    ${storiesHtml}
  </section>
  ${collectionsSection}`;
}

export function plazaView(worldlines, collections, filters, collectionsReady) {
  const lead = worldlines[0];
  const { lanes, stages } = compareJourneys(lead);
  const outcomeStage = stages.at(-1);
  const totalNarrators = worldlines.reduce((s, q) => s + q.routes.reduce((rs, r) => rs + r.narrators.length, 0), 0);
  const totalScenes = worldlines.reduce((s, q) => s + q.routes.reduce((rs, r) => rs + r.narrators.reduce((ns, n) => ns + n.scenes.length, 0), 0), 0);

  return `<section class="hero-composer" aria-labelledby="hero-title">
    <div class="hero-top">
      <div class="kanshan-avatar">${kanshanImg('greet', '刘看山')}</div>
      <div class="hero-copy">
        <p class="hero-kicker">知乎黑客松 S3 · 平行人生时间轴</p>
        <h1 id="hero-title">站在人生岔路口，先去看看平行世界的后来</h1>
        <p class="hero-sub">不是 AI 算命，而是把知乎过来人的真实亲历对齐在同一条时间轴上——输入你的两难选择，或直接对照下方精选世界线。</p>
      </div>
    </div>
    <form id="home-ask-form" class="hero-ask-form">
      <label class="sr-only" for="home-ask-input">输入你的两难选择</label>
      <input id="home-ask-input" name="question" type="text" maxlength="160" placeholder="写下你正在纠结的选择，如：大厂拼搏和考公进体制怎么选？" autocomplete="off">
      <button type="submit" class="primary">生成平行世界线</button>
    </form>
    <div class="hero-chips">
      <span class="hero-chips-label">试试这样问：</span>
      ${HERO_EXAMPLES.map(text => `<button type="button" class="prompt-chip" data-action="home-example" data-value="${esc(text)}">${esc(text)}</button>`).join('')}
    </div>
  </section>

  <section class="lead-showcase" aria-labelledby="lead-title">
    <div class="lead-showcase-head">
      <div>
        <span class="pill-tag pill-tag--blue">主章精选 · 并排对照预览</span>
        <h2 id="lead-title"><a href="${questionLink(lead.id)}">${esc(lead.title)}</a></h2>
      </div>
      <a class="primary" href="${questionLink(lead.id)}">进入完整双线剧场 →</a>
    </div>
    <div class="lead-preview-pair">
      ${lanes.map(({ route, narrator }, i) => {
        const scene = outcomeStage.scenes[i] ?? narrator.scenes.at(-1);
        const excerpt = firstParagraph(scene?.text ?? '').slice(0, 88);
        return `<a class="lead-lane lead-lane--${i === 0 ? 'a' : 'b'}" href="${questionLink(lead.id)}">
          <div class="lead-lane-meta">
            <strong>${esc(route.name)}</strong>
            <span>${esc(narrator.author)} · ${esc(scene?.timeLabel ?? '')}</span>
          </div>
          <p>「${esc(excerpt)}${excerpt.length >= 88 ? '…' : ''}」</p>
          <span class="lead-lane-foot">${route.narrators.length} 位亲历者对照 · 查看全部阶段 →</span>
        </a>`;
      }).join('')}
    </div>
  </section>

  <section class="discovery-shell" aria-label="浏览世界线库">
    <div class="filter-bar">
      <div class="stage-tabs" role="group" aria-label="按人生阶段筛选">
        ${LIFE_STAGES.map(s => `<button type="button" class="stage-tab" data-action="plaza-stage" data-value="${s.id}" aria-pressed="${filters.stage === s.id ? 'true' : 'false'}">${s.label}</button>`).join('')}
      </div>
      <label class="search-box">
        <span class="sr-only">搜索话题或关键词</span>
        <input id="plaza-search" type="search" value="${esc(filters.query)}" placeholder="搜索考研、大厂、留深、转行…" maxlength="80">
      </label>
    </div>
    <div id="plaza-discovery">${plazaDiscoveryContent(worldlines, collections, filters, collectionsReady)}</div>
  </section>

  <footer class="site-footer">
    <span>回到未来 · 已核验 ${worldlines.length} 组深度剧场（${totalNarrators} 位亲历者 / ${totalScenes} 幕）与 ${collectionsReady ? collections.length : 19} 组知乎原答索引</span>
    <div class="footer-links">
      <a href="#/custom">专属提问</a>
      <a href="#/audit">AI 溯源工坊</a>
    </div>
  </footer>`;
}
