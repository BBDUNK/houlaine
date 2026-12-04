import { categories, formats, genders } from '../discovery.js';
import { branchLink, orbitLink } from '../router.js';
import { esc, sourceLink } from './common.js';
import { branchMeta } from './divergence.js';
import { planetFor, planetVisual } from '../planets.js';
import { planetScene } from './planetScene.js';
import { eligibleBranches, galaxyPlanets } from '../galaxy.js';

export function discoveryCard(item, reasons = [], gender = '') {
  const branches = eligibleBranches(item, gender);
  const isStory = item.format === 'story';
  const people = branches.reduce((sum, branch) => sum + galaxyPlanets(branch, gender).length, 0);
  const scenes = isStory ? branches.reduce((sum, branch) => sum + branch.narrators.reduce((count, narrator) => count + narrator.scenes.length, 0), 0) : 0;
  return `<article class="feed-item">
    <div class="feed-item-head">
      <span class="feed-tag">${categories[item.category]} · ${formats[item.format]}</span>
      <span class="feed-stat">${isStory ? `${people} 位讲述者 · ${scenes} 幕` : `${people} 个知乎出处`}</span>
    </div>
    <h2 class="discovery-card-title"><a class="feed-item-title" href="${orbitLink(item, '', gender)}">${esc(item.title)}</a></h2>
    <p class="feed-item-premise">${esc(item.premise)}</p>
    ${reasons.length ? `<p class="match-reason">与你的选择相关 <b>${reasons.map(esc).join('、')}</b></p>` : ''}
    <div class="feed-item-actions" aria-label="可探索的路线星系">
      ${branches.map(branch => {
        const meta = branchMeta(item.branches.indexOf(branch) % 2);
        return `<a class="route-chip route-chip--${meta.tone}" href="${orbitLink(item, branch.id, gender)}">${planetVisual(planetFor(item, branch), { size: 'chip' })}${esc(branch.name)}星系 <span aria-hidden="true">→</span></a>`;
      }).join('')}
      ${isStory ? `<a class="feed-fork-link" href="${branchLink(item)}">先看岔路口 →</a>` : ''}
    </div>
  </article>`;
}

export function answersView(item, branchId, personId, gender, orbit) {
  const selectedGender = Object.hasOwn(genders, gender) ? gender : '';
  const branches = eligibleBranches(item, selectedGender);
  const galaxy = branches.find(branch => branch.id === branchId) ?? branches[0];
  const planets = galaxy ? galaxyPlanets(galaxy, selectedGender) : [];
  const selected = planets.find(planet => planet.id === personId) ?? planets[0];
  const answer = selected?.person;
  const previous = galaxy && planets.find(planet => planet.id === orbit.previousPerson);
  return `<div class="crumb"><a class="back" href="${esc(orbitLink(item, galaxy?.id, selectedGender, selected?.id))}">← 返回星系图</a></div>
    <header class="discovery-heading answer-heading">
      <p class="feed-tag">${categories[item.category]} · 原答对照</p>
      <h1>${esc(item.title)}</h1>
      ${selectedGender ? `<p class="filter-note">${genders[selectedGender]}讲述者 · <a class="back" href="${esc(orbitLink(item, galaxy?.id))}">查看全部星球</a></p>` : ''}
    </header>
    ${answer ? `<div class="orbit-layout">
      <article class="answer-branch answer-landing">
        ${planetScene(item, galaxy, { travel: orbit.travel, selections: orbit.flight.selections, stageLabel: '知乎原答', person: answer,
          memberIndex: selected.index, previous: previous ? planetFor(item, galaxy, undefined, previous.index) : undefined })}
        <div class="answer-body"><h2>${esc(answer.title)}</h2>
        <p class="answer-author">${esc(answer.author)}${answer.gender ? ' · ' + genders[answer.gender] : ''}</p>
        <p>${esc(answer.summary)}</p>
        ${sourceLink(answer.url, answer.url.includes('/answer/') ? '阅读知乎原答' : '阅读知乎原文')}
        </div>
      </article>
      <aside class="landing-panel answer-planet-list" aria-label="可跃迁的星球">
        <h2>这个星系的其他星球</h2>
        ${planets.filter(planet => planet.id !== selected.id).map(planet => `<a href="${esc(branchLink(item, galaxy.id, selectedGender, planet.id))}">
          ${planetVisual(planetFor(item, galaxy, undefined, planet.index), { size: 'chip' })}
          <span>${esc(planet.title)}<small>${esc(planet.person.author)}</small></span><span aria-hidden="true">↗</span>
        </a>`).join('') || '<p>这条路线只有一个符合筛选的星球。</p>'}
        ${branches.filter(branch => branch.id !== galaxy.id).map(branch => `<a class="back" href="${esc(orbitLink(item, branch.id, selectedGender))}">查看${esc(branch.name)}星系 →</a>`).join('')}
      </aside>
    </div>` : '<p class="empty">这个主题暂无符合条件的讲述者。</p>'}`;
}
