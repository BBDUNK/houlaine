import { esc, firstParagraph, kanshanAvatar } from './common.js';
import { answersLink, questionLink } from '../router.js';
import { compareJourneys, laneTone } from '../comparison.js';
import {
  filterItems,
  LIFE_STAGES,
  stageCounts,
  stageForCollection,
  stagesForWorldline,
  THREAD_FILTERS,
  threadCountOf
} from '../domain/catalog.js';
import { describeKanshan, personaInfo, zoneInfo } from '../domain/kanshan.js';

const HERO_EXAMPLES = [
  '大学毕业进厂、考研、出国还是考公？',
  '留一线、去新一线还是回县城？',
  '30岁了，要不要裸辞转行？'
];

const SPOTLIGHT_IDS = ['grad-four-paths', 'city-three-tiers', 'study-domestic-vs-abroad'];

function threadBadge(count) {
  if (count >= 4) return `<span class="thread-badge thread-badge--quad">${count} 线并行</span>`;
  if (count === 3) return `<span class="thread-badge thread-badge--tri">三线并行</span>`;
  return '';
}

export function plazaDiscoveryContent(worldlines, collections, filters, collectionsReady, showAllCollections = false) {
  const matchedStories = filterItems(worldlines, filters, stagesForWorldline);
  const matchedCollections = collectionsReady ? filterItems(collections, filters, stageForCollection) : [];
  const isFiltered = (filters.stage && filters.stage !== 'all') || (filters.threads && filters.threads !== 'all') || Boolean(filters.query?.trim());

  const storiesHtml = matchedStories.length
    ? `<div class="theater-grid">${matchedStories.map(q => {
        const peopleCount = q.routes.reduce((s, r) => s + r.narrators.length, 0);
        const sceneCount = q.routes.reduce((s, r) => s + r.narrators.reduce((sc, n) => sc + n.scenes.length, 0), 0);
        const count = q.routes.length;
        return `<a class="theater-card${count >= 3 ? ' theater-card--multi' : ''}" href="${questionLink(q.id)}">
          <div class="theater-card-top">
            <div class="card-badges">
              <span class="pill-tag">${esc(q.tag)}</span>
              ${threadBadge(count)}
            </div>
            <span class="meta-text">${peopleCount} 位亲历者 · ${sceneCount} 幕</span>
          </div>
          <h3>${esc(q.title)}</h3>
          <p class="theater-card-premise">${esc(q.premise)}</p>
          <div class="dual-pills">
            ${q.routes.map((r, idx) => `<span class="route-pill route-pill--${laneTone(idx)}">${esc(r.name)} · ${r.narrators.length}人</span>`).join('')}
          </div>
          <span class="card-cta">展开${count >= 3 ? count + ' 轨' : '双线'}平行时间轴 →</span>
        </a>`;
      }).join('')}</div>`
    : `<div class="empty-inline">当前星区或关键词下暂无匹配的深度剧场，可看看下方知乎原答索引或 <button type="button" class="text-button" data-action="clear-plaza">查看全部星区</button>。</div>`;

  const visibleCols = (isFiltered || showAllCollections) ? matchedCollections : matchedCollections.slice(0, 9);
  const hiddenCount = matchedCollections.length - visibleCols.length;

  const collectionsSection = collectionsReady
    ? (matchedCollections.length
      ? `<section class="archive-section" aria-labelledby="archive-heading">
          <div class="section-header">
            <div>
              <h2 id="archive-heading">七大星区 · 知乎原答对照库</h2>
              <p class="section-desc">收录 ${matchedCollections.length} 组议题、${matchedCollections.reduce((s, c) => s + c.branches.reduce((bs, b) => bs + b.answers.length, 0), 0)} 篇真实知乎原答导读，点开即可多轨浏览并直达原文。</p>
            </div>
            <span class="section-count">${matchedCollections.length} 组原答</span>
          </div>
          <div class="collection-grid">${visibleCols.map(col => {
            const ansCount = col.branches.reduce((s, b) => s + b.answers.length, 0);
            const bCount = col.branches.length;
            return `<a class="collection-card" href="${answersLink(col.id)}">
              <div class="collection-head">
                <div class="card-badges">
                  <span class="collection-badge">知乎原答</span>
                  ${bCount >= 3 ? `<span class="thread-badge thread-badge--tri">${bCount} 轨</span>` : ''}
                </div>
                <span class="meta-text">${ansCount} 篇原答</span>
              </div>
              <h3>${esc(col.title)}</h3>
              <div class="collection-routes">
                ${col.branches.map((b, i) => `<span class="mini-route mini-route--${laneTone(i)}">${esc(b.name)}</span>`).join('')}
              </div>
            </a>`;
          }).join('')}</div>
          ${hiddenCount > 0 ? `<div class="archive-more"><button type="button" class="secondary" data-action="expand-collections">展开其余 ${hiddenCount} 组知乎原答索引（共 ${matchedCollections.length} 组）</button></div>` : ''}
        </section>`
      : (matchedStories.length ? '' : `<div class="empty-inline">没有找到匹配的议题。<button type="button" class="text-button" data-action="clear-plaza">清除筛选</button></div>`))
    : `<p class="archive-loading">正在后台加载 33 组延伸知乎原答索引…</p>`;

  return `<section aria-labelledby="stories-heading">
    <div class="section-header">
      <div>
        <h2 id="stories-heading">深度平行剧场</h2>
        <p class="section-desc">每幕均由知乎真实亲历逐句核验提炼，支持双线、三线与四线同屏对照，逐句可查原回答。</p>
      </div>
      <span class="section-count" role="status">${matchedStories.length} 组深度世界线</span>
    </div>
    ${storiesHtml}
  </section>
  ${collectionsSection}`;
}

export function plazaSpotlightHtml(worldlines, spotlightIdx = 0) {
  const pool = SPOTLIGHT_IDS.map(id => worldlines.find(w => w.id === id)).filter(Boolean);
  const items = pool.length ? pool : worldlines.slice(0, 3);
  const safeIdx = ((spotlightIdx % items.length) + items.length) % items.length;
  const lead = items[safeIdx];
  const { lanes, stages } = compareJourneys(lead);
  const outcomeStage = stages.at(-1);
  const laneCount = lanes.length;

  return `<div class="lead-showcase-head">
    <div>
      <div class="card-badges">
        <span class="pill-tag pill-tag--blue">焦点平行切片 · ${laneCount} 线实时对照</span>
        ${threadBadge(laneCount)}
      </div>
      <h2 id="lead-title"><a href="${questionLink(lead.id)}">${esc(lead.title)}</a></h2>
    </div>
    <div class="spotlight-controls">
      <div class="spotlight-dots" role="group" aria-label="切换焦点平行议题">
        ${items.map((item, i) => `<button type="button" class="spot-dot" data-action="spotlight-pick" data-value="${i}" aria-pressed="${i === safeIdx ? 'true' : 'false'}">${i + 1}</button>`).join('')}
      </div>
      <a class="primary" href="${questionLink(lead.id)}">进入完整${laneCount}线剧场 →</a>
    </div>
  </div>
  <div class="lead-preview-grid lead-preview-grid--${Math.min(laneCount, 4)}">
    ${lanes.map(({ route, narrator, tone }, i) => {
      const scene = outcomeStage.scenes[i] ?? narrator.scenes.at(-1);
      const excerpt = firstParagraph(scene?.text ?? '').slice(0, laneCount >= 3 ? 64 : 88);
      return `<a class="lead-lane lead-lane--${tone}" href="${questionLink(lead.id)}">
        <div class="lead-lane-meta">
          <strong>${esc(route.name)}</strong>
          <span>${esc(narrator.author)} · ${esc(scene?.timeLabel ?? '')}</span>
        </div>
        <p>「${esc(excerpt)}${excerpt.length >= (laneCount >= 3 ? 64 : 88) ? '…' : ''}」</p>
        <span class="lead-lane-foot">${route.narrators.length} 位亲历者 · 展开完整阶段 →</span>
      </a>`;
    }).join('')}
  </div>`;
}

export function plazaView(worldlines, collections, filters, collectionsReady, {
  kanshan,
  generationOnline = null,
  spotlightIdx = 0,
  showAllCollections = false
} = {}) {
  const counts = stageCounts(worldlines, collectionsReady ? collections : []);
  const totalNarrators = worldlines.reduce((s, q) => s + q.routes.reduce((rs, r) => rs + r.narrators.length, 0), 0);
  const totalScenes = worldlines.reduce((s, q) => s + q.routes.reduce((rs, r) => rs + r.narrators.reduce((ns, n) => ns + n.scenes.length, 0), 0), 0);
  const totalAnswers = collectionsReady ? collections.reduce((s, c) => s + c.branches.reduce((bs, b) => bs + b.answers.length, 0), 0) : 162;
  const multiCount = worldlines.filter(w => threadCountOf(w) >= 3).length;
  const userZone = zoneInfo(kanshan);
  const persona = personaInfo(kanshan);
  const isOffline = generationOnline === false;

  return `<section class="hero-composer" aria-labelledby="hero-title">
    <div class="hero-top">
      <a href="#/kanshan" class="hero-kanshan-link" title="点击定制你的刘看山伴读形象">
        ${kanshanAvatar(kanshan, { size: 'md', animatedPose: 'greet', alt: '刘看山伴读' })}
        <span class="hero-kanshan-edit">定制形象</span>
      </a>
      <div class="hero-copy">
        <div class="hero-kicker-row">
          <p class="hero-kicker">后来呢 · 知乎黑客松 S3 平行人生时间轴</p>
          <span class="mode-pill${isOffline ? ' mode-pill--local' : ' mode-pill--live'}">${isOffline ? '离线体验 · 直搜 46 组已核验议题' : generationOnline === true ? '知乎实时直答已连接' : '正在连接服务…'}</span>
        </div>
        <h1 id="hero-title">如果当年选了另一条路，后来呢？</h1>
        <p class="hero-sub">不是 AI 算命，而是把知乎过来人的真实亲历对齐在同一条时间轴上——已收录 <strong>${worldlines.length} 组深度剧场</strong>（含 ${multiCount} 组三线/四线多轨对照）与 <strong>${collectionsReady ? collections.length : 33} 组知乎原答库</strong>。</p>
      </div>
    </div>

    <form id="home-ask-form" class="hero-ask-form">
      <label class="sr-only" for="home-ask-input">${isOffline ? '搜索站内平行人生议题' : '输入你的两难或多选问题'}</label>
      <input id="home-ask-input" name="question" type="text" maxlength="160" placeholder="${isOffline ? '输入关键词直达站内 46 组真实对照，如：考公、读博、买房、丁克、FIRE…' : '写下你正在纠结的选择，如：大学毕业进厂、考研、出国还是考公？'}" autocomplete="off">
      <button type="submit" class="primary">${isOffline ? '匹配站内平行世界线' : '生成平行世界线'}</button>
    </form>

    <div class="hero-chips">
      <span class="hero-chips-label">试试探索：</span>
      ${HERO_EXAMPLES.map(text => `<button type="button" class="prompt-chip" data-action="home-example" data-value="${esc(text)}">${esc(text)}</button>`).join('')}
      ${kanshan?.zone && kanshan.zone !== 'all' ? `<button type="button" class="prompt-chip prompt-chip--accent" data-action="plaza-stage" data-value="${kanshan.zone}">✨ 进入我的「${esc(userZone.label)}」星区</button>` : ''}
    </div>

    <div class="hero-kanshan-bar">
      <span>当前伴读：<strong>${esc(persona.label)}</strong> · ${esc(describeKanshan(kanshan))}</span>
      <a class="text-button" href="#/kanshan">定制刘看山身份与 5 维装备 →</a>
    </div>
  </section>

  <section class="lead-showcase" id="plaza-spotlight" aria-labelledby="lead-title">
    ${plazaSpotlightHtml(worldlines, spotlightIdx)}
  </section>

  <section class="discovery-shell" id="discovery-shell" aria-label="浏览七大人生星区">
    <div class="filter-bar">
      <div class="stage-tabs" role="group" aria-label="按七大人生星区筛选">
        ${LIFE_STAGES.map(s => `<button type="button" class="stage-tab" data-action="plaza-stage" data-value="${s.id}" aria-pressed="${filters.stage === s.id ? 'true' : 'false'}">${s.label}<span class="tab-count">${counts[s.id] ?? 0}</span></button>`).join('')}
      </div>
      <div class="filter-secondary">
        <div class="thread-tabs" role="group" aria-label="按平行线程数筛选">
          ${THREAD_FILTERS.map(t => `<button type="button" class="thread-tab" data-action="plaza-threads" data-value="${t.id}" aria-pressed="${(filters.threads || 'all') === t.id ? 'true' : 'false'}">${t.label}</button>`).join('')}
        </div>
        <label class="search-box">
          <span class="sr-only">搜索话题、作者或关键词</span>
          <input id="plaza-search" type="search" value="${esc(filters.query)}" placeholder="搜索读博、外企、县城、丁克、FIRE…" maxlength="80">
        </label>
      </div>
    </div>
    <div id="plaza-discovery">${plazaDiscoveryContent(worldlines, collections, filters, collectionsReady, showAllCollections)}</div>
  </section>

  <footer class="site-footer">
    <span>后来呢 · 已核验 ${worldlines.length} 组深度平行剧场（${totalNarrators} 位亲历者 / ${totalScenes} 幕）与 ${collectionsReady ? collections.length : 33} 组知乎原答库（${totalAnswers} 篇原答）</span>
    <div class="footer-links">
      <a href="#/kanshan">定制刘看山</a>
      <a href="#/custom">专属提问</a>
      <a href="#/audit">AI 溯源工坊</a>
    </div>
  </footer>`;
}
