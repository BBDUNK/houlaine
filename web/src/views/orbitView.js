import { categories, genders } from '../discovery.js';
import { eligibleBranches, galaxyPlanets } from '../galaxy.js';
import { branchLink, comparisonLink, orbitLink, readingLink } from '../router.js';
import { back, backToChoice, esc } from './common.js';
import { planetFor, planetVisual } from '../planets.js';
import { companionFigure } from './companionView.js';

// Collision-free orbital coordinates (x%, y%, ringName) around central galactic core (50%, 50%)
const ORBIT_SLOTS = {
  1: [[76, 46, '主轨道']],
  2: [[22, 34, '内轨道'], [78, 66, '外轨道']],
  3: [[22, 28, '内轨道'], [79, 34, '中轨道'], [50, 81, '外轨道']],
  4: [[21, 26, '内轨道'], [79, 27, '中轨道'], [77, 76, '外轨道'], [23, 75, '远轨道']],
  5: [[22, 24, '内轨道'], [78, 25, '中轨道'], [84, 62, '外轨道'], [50, 84, '远轨道'], [18, 65, '边缘轨']],
};

function orbitPosition(count, index) {
  const preset = ORBIT_SLOTS[count];
  if (preset && preset[index]) {
    const [x, y, ring] = preset[index];
    return { x, y, ring };
  }
  // Golden-distributed elliptical orbit for 6+ planets
  const angle = -Math.PI / 2 + (index / count) * Math.PI * 2;
  const layer = index % 2 === 0 ? 1 : 0.78;
  const x = Math.round(50 + Math.cos(angle) * 36 * layer);
  const y = Math.round(50 + Math.sin(angle) * 34 * layer);
  return { x, y, ring: layer === 1 ? '外轨道' : '内轨道' };
}

export function orbitView(item, { branchId, personId, gender, flight, paused, travel, comparePeople }) {
  const filter = Object.hasOwn(genders, gender) ? gender : '';
  const branches = eligibleBranches(item, filter);
  const galaxy = branches.find(branch => branch.id === branchId) ?? branches[0];
  const isStory = item.format === 'story';
  const planets = galaxy ? galaxyPlanets(galaxy, filter) : [];
  const selected = planets.find(member => member.id === personId) ?? planets[0];
  const person = selected?.person;
  const comment = person?.sourceKind === 'comment';
  const comparison = new URLSearchParams(comparePeople);
  if (galaxy) comparison.set('_route', galaxy.id);
  if (personId && person) comparison.set(galaxy.id, person.id);
  const entry = selected && (isStory ? readingLink(item, galaxy, person) : branchLink(item, galaxy.id, filter, selected.id));
  const toneIndex = Math.max(0, item.branches.indexOf(galaxy)) % 4;
  const multiLabel = item.branches.length >= 3 ? `返回 ${item.branches.length} 线历程` : '返回双线历程';

  return `<div class="map-page">
    <div class="crumb">${isStory ? backToChoice(item.id) : ''}${back}</div>
    <header class="page-head">
      <div>
        <p class="eyebrow">${categories[item.category]} · 真实宇宙星系图${branches.length >= 3 ? `（共 ${branches.length} 条分支星系）` : ''}</p>
        <h1>${esc(item.title)}</h1>
      </div>
      ${isStory ? `<a class="secondary" href="${esc(comparisonLink(item, comparison))}">${multiLabel}</a>` : ''}
    </header>
    ${branches.length ? `<nav class="galaxy-picker" aria-label="切换分支星系">${branches.map((branch, idx) => `<a class="galaxy-option course-tone-${idx % 4}" href="${esc(orbitLink(item, branch.id, filter))}" ${branch === galaxy ? 'aria-current="true"' : ''}>
      <span class="galaxy-picker-dot" aria-hidden="true"></span>${esc(branch.name)} <small>${galaxyPlanets(branch, filter).length} 颗星球</small>
    </a>`).join('')}</nav>` : ''}
    ${filter ? `<p class="filter-note">${genders[filter]}讲述者 <a class="back" href="${esc(orbitLink(item, galaxy?.id, '', selected?.id))}">查看全部</a></p>` : ''}
    ${selected ? `<div class="orbit-layout">
      <section class="galaxy-map galaxy-cosmos star-field course-tone-${toneIndex}"
        aria-label="${esc(galaxy.name)}星系" data-paused="${paused}" data-flight-map="orbit-${esc(item.id)}-${esc(galaxy.id)}">
        <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
        <div class="galaxy-nebula" aria-hidden="true"></div>
        <header class="galaxy-map-head">
          <div>
            <h2>${esc(galaxy.name)} · 星系轨道图</h2>
            <p>围绕星系核分布着 ${planets.length} 位知乎亲历者的星球，点击任意轨道星球跃迁着陆。</p>
          </div>
          ${planets.length > 1 ? `<button class="text-button orbit-motion" type="button" data-action="orbit-motion" aria-pressed="${paused}">${paused ? '恢复公转' : '暂停公转'}</button>` : ''}
        </header>

        <div class="galaxy-stage course-layer" data-count="${planets.length}">
          <svg class="galaxy-orbit-rings" viewBox="0 0 600 440" preserveAspectRatio="none" aria-hidden="true">
            <ellipse cx="300" cy="220" rx="115" ry="74" class="orbit-ring orbit-ring--1"/>
            <ellipse cx="300" cy="220" rx="195" ry="132" class="orbit-ring orbit-ring--2"/>
            <ellipse cx="300" cy="220" rx="268" ry="184" class="orbit-ring orbit-ring--3"/>
          </svg>

          <div class="galaxy-core" data-course-origin aria-hidden="true">
            <span class="galaxy-core-halo"></span>
            <span class="galaxy-core-sun"></span>
            <span class="galaxy-core-label">${esc(galaxy.name)}</span>
          </div>

          <div class="galaxy-planets" data-count="${planets.length}">
            ${planets.map((member, idx) => {
              const planet = planetFor(item, galaxy, undefined, member.index);
              const active = member.id === selected.id;
              const pos = orbitPosition(planets.length, idx);
              return `<a class="galaxy-planet planet-tone--${planet.tone}${active ? ' is-selected' : ''}"
                style="--orbit-x:${pos.x}%;--orbit-y:${pos.y}%;--orbit-delay:${(idx * -2.3).toFixed(1)}s"
                href="${esc(orbitLink(item, galaxy.id, filter, member.id))}"
                ${active ? 'aria-current="location"' : ''} aria-label="${esc(member.title)}的星球 · ${pos.ring}">
                <span class="galaxy-planet-art" style="--member-scale:${planet.scale}" data-course="${esc(member.id)}" ${active ? 'data-course-active' : ''} aria-hidden="true">
                  ${planetVisual(planet)}
                  ${active ? `<span class="map-voyager" data-travel="${travel ?? ''}">${companionFigure(flight.selections, 'map')}</span>` : ''}
                </span>
                <span class="galaxy-planet-meta">
                  <strong>${esc(member.title)}</strong>
                  <small>${isStory ? `${member.person.scenes.length} 幕 · ${pos.ring}` : esc(member.person.author)}</small>
                </span>
              </a>`;
            }).join('')}
          </div>
        </div>
      </section>
      <section id="landing-panel" class="landing-panel surface" aria-label="当前选中的星球">
        <div aria-live="polite" aria-atomic="true">
          <p class="eyebrow">${esc(galaxy.name)} · ${isStory ? `${person.scenes.length} 幕真实亲历` : esc(person.author)}</p>
          <h2>${esc(selected.title)}</h2>
          ${isStory && person.badge ? `<p class="landing-badge">${esc(person.badge)}</p>` : ''}
          <p class="landing-preview">${esc(isStory ? person.scenes[0].text.split(/\n\s*\n/)[0] : person.summary)}</p>
        </div>
        <a class="primary landing-primary" href="${esc(entry)}">${comment ? '着陆星球，读评论亲历' : '着陆星球，开始阅读'} <span aria-hidden="true">→</span></a>
      </section>
    </div>` : `<div class="empty surface"><h2>这个筛选暂无符合的答主</h2><a class="secondary" href="${esc(orbitLink(item))}">查看全部星球</a></div>`}
  </div>`;
}
