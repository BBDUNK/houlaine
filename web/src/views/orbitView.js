import { categories, formats, genders } from '../discovery.js';
import { eligibleBranches, galaxyPlanets } from '../galaxy.js';
import { branchLink, orbitLink, readingLink } from '../router.js';
import { back, esc } from './common.js';
import { planetFor, planetVisual } from '../planets.js';
import { companionFigure } from './companionView.js';

export function orbitView(item, { branchId, personId, gender, flight, paused, travel }) {
  const filter = Object.hasOwn(genders, gender) ? gender : '';
  const branches = eligibleBranches(item, filter);
  const galaxy = branches.find(branch => branch.id === branchId) ?? branches[0];
  const isStory = item.format === 'story';
  const planets = galaxy ? galaxyPlanets(galaxy, filter) : [];
  const selected = planets.find(member => member.id === personId) ?? planets[0];
  const person = selected?.person;
  const entryUrl = selected && (isStory ? readingLink(item, galaxy, person) : branchLink(item, galaxy.id, filter, selected.id));
  return `<div class="crumb">${back}<span aria-hidden="true">/</span><a class="back" href="#/">我的航线</a></div>
    <header class="galaxy-heading">
      <p class="orbit-topic">${categories[item.category]} · ${formats[item.format]}</p>
      <h1>${esc(item.title)}</h1><p>${esc(item.premise)}</p>
      ${branches.length ? `<nav class="galaxy-picker" aria-label="切换路线星系">${branches.map(branch => {
        const active = branch.id === galaxy.id;
        return `<a class="galaxy-option" href="${esc(orbitLink(item, branch.id, filter))}" ${active ? 'aria-current="true"' : ''}>
          <span>${esc(branch.name)}星系</span><small>${galaxyPlanets(branch, filter).length} 颗星球</small></a>`;
      }).join('')}</nav>` : ''}
      ${filter ? `<p class="filter-note">${genders[filter]}讲述者 · <a class="back" href="${esc(orbitLink(item, galaxy?.id, '', selected?.id))}">查看全部星球</a></p>` : ''}
    </header>
    ${selected ? `<div class="orbit-layout galaxy-layout">
      <section class="orbit-map galaxy-map" aria-label="${esc(galaxy.name)}星系" data-paused="${paused}">
        <header class="galaxy-map-head">
          <div><h2>${esc(galaxy.name)}星系</h2><p>选择一颗星球，看看谁在那里。</p></div>
          ${planets.length > 1 ? `<button class="text-button orbit-motion" type="button" data-action="orbit-motion" aria-pressed="${paused}">${paused ? '恢复运转' : '暂停运转'}</button>` : ''}
        </header>
        <div class="galaxy-planets" data-count="${planets.length}">
          <div class="galaxy-rings" aria-hidden="true"></div>
          ${planets.map(member => {
            const planet = planetFor(item, galaxy, undefined, member.index);
            const active = member.id === selected.id;
            return `<a class="galaxy-planet planet-tone--${planet.tone}" href="${esc(orbitLink(item, galaxy.id, filter, member.id))}"
              ${active ? 'aria-current="location"' : ''} aria-label="${esc(member.title)}的星球">
              <span class="galaxy-planet-art" style="--member-scale:${planet.scale}" aria-hidden="true">
                ${planetVisual(planet)}
                ${active ? `<span class="map-voyager" data-travel="${travel ?? ''}">${companionFigure(flight.selections, 'map')}</span>` : ''}
              </span>
              <strong>${esc(member.title)}</strong>
              <small>${isStory ? `${member.person.scenes.length} 幕` : esc(member.person.author)}</small>
            </a>`;
          }).join('')}
        </div>
      </section>
      <section id="landing-panel" class="landing-panel galaxy-landing" aria-label="当前选中的星球">
        <div aria-live="polite" aria-atomic="true">
          <p class="orbit-topic">已选星球 · ${isStory ? person.scenes.length + ' 幕亲历' : '知乎原答'}</p>
          <h2>${esc(selected.title)}</h2>
          <p class="landing-premise">${esc(isStory ? person.badge || person.scenes[0].stage : person.summary)}</p>
          ${isStory ? `<p class="landing-preview">${esc(person.scenes[0].text)}</p>` : `<p class="filter-note">讲述者 · ${esc(person.author)}</p>`}
        </div>
        <a class="primary landing-primary" href="${esc(entryUrl)}">${isStory ? '着陆，开始阅读' : '着陆，查看原答'} <span aria-hidden="true">→</span></a>
      </section>
    </div>` : '<section class="landing-panel"><h2>暂无符合筛选条件的星球</h2></section>'}`;
}
