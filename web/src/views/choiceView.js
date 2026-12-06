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
    <section class="journey-suggestions choice-options" aria-labelledby="choice-options-title">
      <h2 id="choice-options-title">选择一条路</h2>
      <ul>${q.routes.map(route => `<li>
        <button type="button" class="journey-suggestion surface" data-action="choose" data-route="${esc(route.id)}">
          ${planetVisual(planetFor(q, route), { size: 'chip' })}<span>${esc(route.name)}</span>
        </button>
      </li>`).join('')}</ul>
    </section>
    ${verified ? `<div class="button-row entry-links"><button type="button" class="primary" data-action="custom-compare">${label} →</button></div>` : ''}
  </div>`;
}
