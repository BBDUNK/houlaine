import { back, esc } from './common.js';
import { comparisonLink } from '../router.js';
import { planetFor, planetVisual } from '../planets.js';

export function choiceView(q, { featured = false, verified = false } = {}) {
  const compare = featured ? `<a class="primary" href="${comparisonLink(q)}">比较两条历程 <span aria-hidden="true">→</span></a>`
    : verified ? '<button type="button" class="primary" data-action="custom-compare">比较两条历程 →</button>' : '';
  return `<div class="choice-page">
    ${featured ? `<div class="crumb">${back}</div>` : ''}
    <header class="page-head">
      <div><h1>${esc(q.title)}</h1><p>${esc(q.premise)}</p></div>
    </header>
    <div class="choice-board star-field" data-flight-map="choice-${esc(q.id)}">
      <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
      <div class="atlas-fork course-layer"><span class="course-origin" data-course-origin aria-hidden="true"></span><span>路口</span></div>
      <div class="choice-grid course-layer">${q.routes.map((route, i) => {
      const people = route.narrators.map(person => esc(person.author)).join('、');
      return `<article class="choice-card surface lane-${i % 2}">
        <span class="choice-planet course-tone-${i % 2}" data-course="${esc(route.id)}" data-course-active>${planetVisual(planetFor(q, route), { size: 'card' })}</span>
        <h2>${esc(route.name)}</h2>
        <p>${route.narrators.length} 位答主 · ${people}</p>
        <button type="button" class="secondary" data-action="choose" data-route="${esc(route.id)}" aria-label="看${esc(route.name)}的人后来怎样">看他们的后来 →</button>
      </article>`;
    }).join('')}</div></div>
    ${compare ? `<div class="button-row entry-links">${compare}</div>` : ''}
  </div>`;
}
