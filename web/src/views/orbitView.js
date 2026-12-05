import { categories, genders } from '../discovery.js';
import { eligibleBranches, galaxyPlanets } from '../galaxy.js';
import { branchLink, comparisonLink, orbitLink, readingLink } from '../router.js';
import { back, backToChoice, esc } from './common.js';
import { planetFor, planetVisual } from '../planets.js';
import { companionFigure } from './companionView.js';

export function orbitView(item, { branchId, personId, gender, flight, paused, travel, comparePeople }) {
  const filter = Object.hasOwn(genders, gender) ? gender : '';
  const branches = eligibleBranches(item, filter);
  const galaxy = branches.find(branch => branch.id === branchId) ?? branches[0];
  const isStory = item.format === 'story';
  const planets = galaxy ? galaxyPlanets(galaxy, filter) : [];
  const selected = planets.find(member => member.id === personId) ?? planets[0];
  const person = selected?.person;
  const comparison = new URLSearchParams(comparePeople);
  if (galaxy) comparison.set('_route', galaxy.id);
  if (personId && person) comparison.set(galaxy.id, person.id);
  const entry = selected && (isStory ? readingLink(item, galaxy, person) : branchLink(item, galaxy.id, filter, selected.id));
  const toneIndex = Math.max(0, item.branches.indexOf(galaxy)) % 4;
  const multiLabel = item.branches.length >= 3 ? `返回 ${item.branches.length} 线历程` : '返回双线历程';
  return `<div class="map-page">
    <div class="crumb">${isStory ? backToChoice(item.id) : ''}${back}</div>
    <header class="page-head">
      <div><p class="eyebrow">${categories[item.category]} · 答主星系${branches.length >= 3 ? `（共 ${branches.length} 条分支）` : ''}</p><h1>${esc(item.title)}</h1></div>
      ${isStory ? `<a class="secondary" href="${esc(comparisonLink(item, comparison))}">${multiLabel}</a>` : ''}
    </header>
    ${branches.length ? `<nav class="galaxy-picker" aria-label="选择路线">${branches.map(branch => `<a class="galaxy-option" href="${esc(orbitLink(item, branch.id, filter))}" ${branch === galaxy ? 'aria-current="true"' : ''}>${esc(branch.name)} <small>${galaxyPlanets(branch, filter).length} 位答主</small></a>`).join('')}</nav>` : ''}
    ${filter ? `<p class="filter-note">${genders[filter]}讲述者 <a class="back" href="${esc(orbitLink(item, galaxy?.id, '', selected?.id))}">查看全部</a></p>` : ''}
    ${selected ? `<div class="orbit-layout">
      <section class="galaxy-map star-field course-tone-${toneIndex}"
        aria-label="${esc(galaxy.name)}星系" data-paused="${paused}" data-flight-map="orbit-${esc(item.id)}-${esc(galaxy.id)}">
        <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
        <header class="galaxy-map-head">
          <div><h2>选择答主星球</h2><p>点一颗星球，预览这位答主的经历。</p></div>
          ${planets.length > 1 ? `<button class="text-button orbit-motion" type="button" data-action="orbit-motion" aria-pressed="${paused}">${paused ? '恢复运转' : '暂停运转'}</button>` : ''}
        </header>
        <div class="galaxy-launch course-layer"><span class="course-origin" data-course-origin aria-hidden="true"></span><span>${esc(galaxy.name)} · 入口</span></div>
        <div class="galaxy-planets course-layer" data-count="${planets.length}">
          ${planets.map(member => {
            const planet = planetFor(item, galaxy, undefined, member.index);
            const active = member.id === selected.id;
            return `<a class="galaxy-planet planet-tone--${planet.tone}" href="${esc(orbitLink(item, galaxy.id, filter, member.id))}"
              ${active ? 'aria-current="location"' : ''} aria-label="${esc(member.title)}的星球">
              <span class="galaxy-planet-art" style="--member-scale:${planet.scale}" data-course="${esc(member.id)}" ${active ? 'data-course-active' : ''} aria-hidden="true">
                ${planetVisual(planet)}
                ${active ? `<span class="map-voyager" data-travel="${travel ?? ''}">${companionFigure(flight.selections, 'map')}</span>` : ''}
              </span>
              <strong>${esc(member.title)}</strong>
              <small>${isStory ? `${member.person.scenes.length} 幕` : esc(member.person.author)}</small>
            </a>`;
          }).join('')}
        </div>
      </section>
      <section id="landing-panel" class="landing-panel surface" aria-label="当前选中的星球">
        <div aria-live="polite" aria-atomic="true">
          <p class="eyebrow">${isStory ? `${person.scenes.length} 幕亲历` : esc(person.author) + ' · 知乎原答'}</p>
          <h2>${esc(selected.title)}</h2>
          ${isStory && person.badge ? `<p class="landing-badge">${esc(person.badge)}</p>` : ''}
          <p class="landing-preview">${esc(isStory ? person.scenes[0].text.split(/\n\s*\n/)[0] : person.summary)}</p>
        </div>
        <a class="primary landing-primary" href="${esc(entry)}">${isStory ? '着陆，开始阅读' : '着陆，查看原答'} <span aria-hidden="true">→</span></a>
      </section>
    </div>` : `<div class="empty surface"><h2>这个筛选暂无符合的答主</h2><a class="secondary" href="${esc(orbitLink(item))}">查看全部星球</a></div>`}
  </div>`;
}
