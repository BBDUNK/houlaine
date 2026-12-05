import { compareJourneys } from '../comparison.js';
import { orbitLink, readingLink } from '../router.js';
import { planetFor, planetVisual } from '../planets.js';
import { back, backToChoice, esc } from './common.js';

function readControl(question, route, narrator, scene, label, custom) {
  const name = esc(label + ' · ' + narrator.author + ' · ' + scene.timeLabel);
  if (custom) return `<button type="button" class="text-button" data-action="compare-read" data-route="${esc(route.id)}" data-person="${esc(narrator.id)}" data-stage="${esc(scene.stage)}" aria-label="${name}">${esc(label)} →</button>`;
  return `<a class="back" href="${esc(readingLink(question, route, narrator, scene))}" aria-label="${name}">${esc(label)} <span aria-hidden="true">→</span></a>`;
}

export function comparisonView(question, people, { custom = false } = {}) {
  const { lanes, stages } = compareJourneys(question, people);
  const current = stages[Number(people.get('_stage'))] ? Number(people.get('_stage')) : 0;
  const active = stages[current];
  const map = lanes.find(({ route }) => route.id === people.get('_route')) ?? lanes[0];
  const mapUrl = orbitLink(question, map.route.id, '', map.narrator.id);
  return `<div class="comparison-page">
    ${custom ? '' : `<div class="crumb">${backToChoice(question.id)}${back}</div>`}
    <header class="page-head comparison-head">
      <div><p class="eyebrow">航线对照</p><h1>${esc(question.title)}</h1></div>
      ${custom ? '<button type="button" class="secondary" data-action="choose-again">返回生成结果</button>' :
        `<a class="secondary" href="${esc(mapUrl)}">查看答主星系 <span aria-hidden="true">→</span></a>`}
    </header>
    <section class="comparison-atlas star-field" aria-label="两位答主各自的航线">
      <div class="atlas-people">
        ${lanes.map(({ route, narrator }, index) => `<div class="atlas-person course-tone-${index % 2}">
          ${planetVisual(planetFor(question, route, undefined, route.narrators.indexOf(narrator)), { size: 'card' })}
          <div>${route.narrators.length > 1 ? `<label for="journey-person-${index}">${esc(route.name)}</label>
            <select id="journey-person-${index}" data-compare-route="${esc(route.id)}">
              ${route.narrators.map(person => `<option value="${esc(person.id)}" ${person === narrator ? 'selected' : ''}>${esc(person.author)}</option>`).join('')}
            </select>` : `<p class="atlas-route">${esc(route.name)}</p><p>${esc(narrator.author)}</p>`}
          </div>
        </div>`).join('')}
      </div>
      <nav class="atlas-nav" aria-label="沿答主航线查看阶段" data-flight-map="compare-${esc(question.id)}">
        <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
        <div class="atlas-fork course-layer"><span class="course-origin" data-course-origin aria-hidden="true"></span><span>路口</span></div>
        <div class="atlas-routes course-layer" style="--stage-count:${stages.length}">
          ${lanes.map(({ route, narrator }, lane) => `<ol class="atlas-track course-tone-${lane % 2}" aria-label="${esc(route.name)} · ${esc(narrator.author)}">
            ${stages.map(({ label, scenes }, index) => {
              const scene = scenes[lane];
              return `<li><button class="atlas-step" type="button" data-action="compare-stage" data-value="${index}"
                aria-label="${esc(label + ' · ' + narrator.author)}" aria-controls="phase-details" ${index === current ? 'aria-current="step"' : ''}>
                <span class="atlas-node course-node" data-course="${esc(narrator.id)}-${lane}"
                  ${index === current ? 'data-course-active' : ''} ${scene ? '' : 'data-course-gap'} aria-hidden="true"></span>
                <strong>${esc(label)}</strong><small>${esc(scene?.timeLabel ?? '未记录')}</small>
              </button></li>`;
            }).join('')}
          </ol>`).join('')}
        </div>
      </nav>
    </section>
    <section id="phase-details" class="phase-section" data-outcome="${active.outcome}" aria-labelledby="journey-stop-${current}">
      <div class="section-head">
        <div><p class="eyebrow">阶段 ${current + 1} / ${stages.length}</p><h2 id="journey-stop-${current}" tabindex="-1">${esc(active.label)}</h2></div>
        ${active.outcome ? '' : `<button type="button" class="secondary" data-action="compare-stage" data-value="${stages.length - 1}">先看结果 <span aria-hidden="true">↓</span></button>`}
      </div>
      <div class="phase-pair">
        ${lanes.map(({ route, narrator }, lane) => {
          const scene = active.scenes[lane];
          const recent = narrator.scenes.at(-1);
          return `<article class="phase-story surface lane-${lane % 2}">
            <p class="phase-route">${esc(route.name)} <span>· ${esc(narrator.author)}</span></p>
            ${scene ? `<h3>${esc(scene.timeLabel)}</h3>
              <p>${esc(scene.text.split(/\n\s*\n/)[0])}</p>
              ${readControl(question, route, narrator, scene, '读完整这一幕', custom)}`
              : `<p class="phase-gap">${active.outcome ? '这位答主未交代后续。' : '这位答主未单独记录这一段。'}</p>
                ${active.outcome && recent ? readControl(question, route, narrator, recent, '读最后一幕', custom) : ''}`}
          </article>`;
        }).join('')}
      </div>
      <div class="phase-controls button-row">
        ${current ? `<button type="button" class="secondary" data-action="compare-stage" data-value="${current - 1}">← ${esc(stages[current - 1].label)}</button>` : ''}
        ${active.outcome ? '<button type="button" class="secondary" data-action="compare-stage" data-value="0">回到起点</button>' :
          `<button type="button" class="primary" data-action="compare-stage" data-value="${current + 1}">下一阶段 · ${esc(stages[current + 1].label)} <span aria-hidden="true">→</span></button>`}
      </div>
    </section>
  </div>`;
}
