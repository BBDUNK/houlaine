import { categories, genders } from '../discovery.js';
import { branchLink, comparisonLink, orbitLink } from '../router.js';
import { esc, sourceLink } from './common.js';
import { planetFor, planetVisual } from '../planets.js';
import { planetScene } from './planetScene.js';
import { eligibleBranches, galaxyPlanets } from '../galaxy.js';

function laneCountLabel(count) {
  if (count === 2) return '比较两条历程';
  if (count === 3) return '三线历程对照';
  if (count === 4) return '四线全景对照';
  return `比较 ${count} 条历程`;
}

export function discoveryCard(item, gender = '') {
  const branches = eligibleBranches(item, gender);
  const story = item.format === 'story';
  const people = branches.reduce((sum, branch) => sum + galaxyPlanets(branch, gender).length, 0);
  const href = story ? comparisonLink(item) : orbitLink(item, '', gender);
  const multi = item.branches.length >= 3;
  return `<article class="topic-card surface${multi ? ' topic-card--multi' : ''}">
    <a class="topic-card-link" href="${esc(href)}">
      <div class="topic-card-meta">
        <span>${categories[item.category]}${multi ? ` · <b>${item.branches.length} 条路线</b>` : ''}</span>
        <span>${story ? people + ' 位答主' : people + ' 篇知乎原答'}</span>
      </div>
      <h3>${esc(item.title)}</h3>
      <p>${esc(item.premise)}</p>
      <div class="topic-routes">
        ${branches.map((branch, index) => `<span class="topic-route topic-route--${index % 4}">${esc(branch.name)}</span>`).join('')}
      </div>
      <span class="topic-card-action">${story ? laneCountLabel(branches.length) : '查看答主星球与原答'} <span aria-hidden="true">→</span></span>
    </a>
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
  const galaxyTone = Math.max(0, item.branches.indexOf(galaxy)) % 4;
  return `<div class="answer-page">
    <div class="crumb"><a class="back" href="${esc(orbitLink(item, galaxy?.id, selectedGender, selected?.id))}">← 返回星系图</a></div>
    <header class="page-head">
      <div><p class="eyebrow">${categories[item.category]} · 知乎原答${branches.length >= 3 ? ` · ${branches.length} 轨分支` : ''}</p><h1>${esc(item.title)}</h1>
      ${selectedGender ? `<p>${genders[selectedGender]}讲述者 <a class="back" href="${esc(orbitLink(item, galaxy?.id))}">查看全部</a></p>` : ''}</div>
    </header>
    ${answer ? `<div class="orbit-layout answer-layout">
      <article class="answer-landing surface">
        ${planetScene(item, galaxy, { travel: orbit.travel, selections: orbit.flight.selections, stageLabel: '知乎原答', person: answer,
          memberIndex: selected.index, previous: previous ? planetFor(item, galaxy, undefined, previous.index) : undefined })}
        <div class="answer-body">
          <p class="eyebrow">${esc(answer.author)}${answer.gender ? ' · ' + genders[answer.gender] : ''} · 编辑导读</p>
          <h2>${esc(answer.title)}</h2>
          <p>${esc(answer.summary)}</p>
          ${sourceLink(answer.url, answer.url.includes('/answer/') ? '阅读知乎原答' : '阅读知乎原文', 'primary')}
        </div>
      </article>
      <aside class="answer-planet-list surface course-tone-${galaxyTone}" aria-label="切换答主" data-flight-map="answers-${esc(item.id)}-${esc(galaxy.id)}">
        <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
        <h2 class="course-layer answer-origin"><span class="course-node" data-course-origin aria-hidden="true"></span>${esc(galaxy.name)}</h2>
        <ul class="course-layer">${planets.map(planet => `<li><a href="${esc(branchLink(item, galaxy.id, selectedGender, planet.id))}" ${planet.id === selected.id ? 'aria-current="true"' : ''}>
          <span data-course="${esc(planet.id)}" ${planet.id === selected.id ? 'data-course-active' : ''}>${planetVisual(planetFor(item, galaxy, undefined, planet.index), { size: 'chip' })}</span>
          <span>${esc(planet.title)}<small>${esc(planet.person.author)}</small></span>
        </a></li>`).join('')}</ul>
        <div class="other-branch-links course-layer">
          ${branches.filter(branch => branch.id !== galaxy.id).map(branch => `<a class="back" href="${esc(orbitLink(item, branch.id, selectedGender))}">换看「${esc(branch.name)}」星系 →</a>`).join('')}
        </div>
      </aside>
    </div>` : `<div class="empty surface"><h2>暂无符合筛选的讲述者</h2><a class="secondary" href="${esc(orbitLink(item))}">查看这个问题的全部答主</a></div>`}
  </div>`;
}
