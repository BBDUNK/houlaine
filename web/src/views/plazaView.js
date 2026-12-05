import { categories, formats, genders, threadModes } from '../discovery.js';
import { eligibleBranches, galaxyPlanets, matchesGender } from '../galaxy.js';
import { discoveryCard } from './discoveryCards.js';
import { esc } from './common.js';
import { planetFor, planetVisual } from '../planets.js';

const select = (name, label, options, selected) => `<label class="field">${label}
  <select name="${name}">
    <option value="">全部</option>
    ${Object.entries(options).map(([value, title]) => `<option value="${value}" ${value === selected ? 'selected' : ''}>${title}</option>`).join('')}
  </select></label>`;

const laneLabels = { 2: '双线 两线 二线', 3: '三线 多轨', 4: '四线 多轨' };

const FEATURED_ORDER = [
  'grad-four-paths',
  'study-domestic-vs-abroad',
  'city-three-tiers',
  'bigtech-vs-civil-service',
  'post-cubicle-three',
  'thirty-relationship-three',
  'childhood-three-roots',
  'work-vs-postgrad-retry',
  'pivot-vs-stay-deep',
  'city-choice',
];

export function plazaResults(catalog, filters) {
  const terms = filters.query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const results = catalog.filter(item => {
    if (filters.category && item.category !== filters.category) return false;
    if (filters.format && item.format !== filters.format) return false;
    if (filters.threads === 'multi' && item.branches.length < 3) return false;
    if (filters.threads === 'dual' && item.branches.length !== 2) return false;
    if (filters.gender && !item.genders.includes(filters.gender)) return false;
    if (!terms.length) return true;
    const text = [item.title, item.premise, categories[item.category], formats[item.format], laneLabels[item.branches.length], ...eligibleBranches(item, filters.gender).flatMap(branch => [
      branch.name, ...(branch.answers ?? branch.narrators).filter(answer => matchesGender(answer, filters.gender))
        .flatMap(answer => [answer.title, answer.author, answer.summary, answer.badge]),
    ])].join(' ').toLocaleLowerCase();
    return terms.every(term => text.includes(term));
  }).sort((a, b) => {
    const rank = item => {
      const idx = FEATURED_ORDER.indexOf(item.id);
      if (idx >= 0) return idx;
      if (item.format === 'story') return 50;
      return item.branches.length >= 3 ? 100 : 200;
    };
    return rank(a) - rank(b);
  });
  const totalSamples = results.reduce((sum, item) => sum + item.branches.reduce((bs, b) => bs + galaxyPlanets(b, filters.gender).length, 0), 0);
  return `<div class="section-head result-head"><h2>${categories[filters.category] ?? '全部星区'}</h2>
      <p class="result-count" role="status">找到 ${results.length} 个主题 · ${totalSamples} 份经历</p></div>
    ${results.length ? `<div class="topic-grid">${results.map(item => discoveryCard(item, filters.gender)).join('')}</div>` :
      `<div class="empty surface"><h3>没有匹配的主题</h3><p>试试缩短关键词，或放宽筛选条件。</p>
      <button type="button" class="secondary" data-action="clear-filters">清除筛选</button></div>`}`;
}

export function filterLabel(filters) {
  return [categories[filters.category], threadModes[filters.threads], formats[filters.format], genders[filters.gender]]
    .filter(Boolean).join(' · ') || '星区与筛选条件';
}

export function plazaView(catalog, filters) {
  const counts = Object.fromEntries(Object.keys(categories).map(id => [id, catalog.filter(item => item.category === id).length]));
  const multiCount = catalog.filter(item => item.branches.length >= 3).length;
  return `<div class="plaza-page">
    <header class="page-head">
      <div><h1>找一个你关心的问题</h1><p>${catalog.length} 个人生路口，其中 ${multiCount} 个可以沿三条或更多路线探索。</p></div>
      <a class="secondary" href="#/custom">自己提一个问题</a>
    </header>
    <form id="plaza-filters" class="catalog-filter surface" role="search" aria-label="筛选世界线">
      <label class="field plaza-query">搜索主题<input type="search" name="query" maxlength="120" value="${esc(filters.query)}" placeholder="搜四线、读博、外企、丁克、FIRE、县城…"></label>
      <input type="hidden" name="category" value="${esc(filters.category)}">
      <details class="catalog-options">
        <summary>${esc(filterLabel(filters))}</summary>
        <nav class="sector-board star-field" aria-label="按七大星区筛选" data-flight-map="sectors">
          <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
          <button class="sector-origin course-layer" type="button" data-action="plaza-sector" data-value="" aria-pressed="${!filters.category}">
            <span class="course-origin" data-course-origin aria-hidden="true"></span>全部星区（${catalog.length}）
          </button>
          <div class="sector-grid course-layer">
            ${Object.entries(categories).map(([id, label], index) => `<button type="button" class="sector course-tone-${index % 4}"
              data-action="plaza-sector" data-value="${id}" aria-pressed="${filters.category === id}">
              <span data-course="${id}" ${filters.category === id ? 'data-course-active' : ''}>${planetVisual(planetFor({ category: id }), { size: 'chip' })}</span>
              <span>${label}</span>
              <small class="sector-count">${counts[id] ?? 0} 组</small>
            </button>`).join('')}
          </div>
        </nav>
        <div class="catalog-fields">
          ${select('threads', '路线数量', threadModes, filters.threads)}
          ${select('format', '内容形式', formats, filters.format)}
          ${select('gender', '讲述者性别', genders, filters.gender)}
        </div>
      </details>
      <button type="button" class="text-button filter-clear" data-action="clear-filters" ${Object.values(filters).some(Boolean) ? '' : 'hidden'}>清除筛选</button>
    </form>
    <section id="plaza-results" aria-label="筛选结果">${plazaResults(catalog, filters)}</section>
  </div>`;
}
