import { back, esc } from './common.js';
import { comparisonLink, orbitLink } from '../router.js';
import { planetFor, planetVisual } from '../planets.js';

export function choiceView(q, { featured = false, verified = false } = {}) {
  const count = q.routes.length;
  const label = count === 2 ? '比较两条路' : `比较 ${count} 条路`;
  return `<div class="choice-page">
    ${featured ? `<div class="crumb">${back}</div>` : ''}
    <header class="page-head">
      <div>
        <h1>${esc(q.title)}</h1>
        <p>${esc(q.premise)}</p>
        ${featured ? `<div class="button-row entry-links">
          <a class="primary" href="${comparisonLink(q)}">${label} <span aria-hidden="true">→</span></a>
          <a class="secondary" href="${esc(orbitLink(q))}">查看答主星系图</a>
        </div>` : ''}
      </div>
    </header>
    <div class="choice-board star-field" data-flight-map="choice-${esc(q.id)}">
      <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
      <div class="atlas-fork course-layer"><span class="course-origin" data-course-origin aria-hidden="true"></span><span>路口</span></div>
      <div class="choice-grid course-layer" data-count="${Math.min(count, 4)}">${q.routes.map((route, i) => {
      const people = route.narrators.map(person => esc(person.author)).join('、');
      return `<article class="choice-card surface lane-${i % 4}">
        <span class="choice-planet course-tone-${i % 4}" data-course="${esc(route.id)}" data-course-active>${planetVisual(planetFor(q, route), { size: 'card' })}</span>
        <h2>${esc(route.name)}</h2>
        <p>${route.narrators.length} 位答主 · ${people}</p>
        <button type="button" class="secondary" data-action="choose" data-route="${esc(route.id)}" aria-label="读「${esc(route.name)}」的故事">读这条路的故事 <span aria-hidden="true">→</span></button>
      </article>`;
    }).join('')}</div></div>
    ${verified ? `<div class="button-row entry-links"><button type="button" class="primary" data-action="custom-compare">${label} →</button></div>` : ''}
  </div>`;
}
