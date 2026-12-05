import { alternativeForGap, compareJourneys } from '../comparison.js';
import { orbitLink, readingLink } from '../router.js';
import { planetFor, planetVisual } from '../planets.js';
import { back, backToChoice, esc, sourceLink } from './common.js';

function readControl(question, route, narrator, scene, label, custom) {
  const name = esc(label + ' · ' + narrator.author + ' · ' + scene.timeLabel);
  if (custom) return `<button type="button" class="text-button" data-action="compare-read" data-route="${esc(route.id)}" data-person="${esc(narrator.id)}" data-stage="${esc(scene.stage)}" aria-label="${name}">${esc(label)} →</button>`;
  return `<a class="back" href="${esc(readingLink(question, route, narrator, scene))}" aria-label="${name}">${esc(label)} <span aria-hidden="true">→</span></a>`;
}

export function comparisonView(question, people, { custom = false } = {}) {
  const { lanes, allLanes, stages } = compareJourneys(question, people);
  const current = stages[Number(people.get('_stage'))] ? Number(people.get('_stage')) : 0;
  const active = stages[current];
  const map = lanes.find(({ route }) => route.id === people.get('_route')) ?? lanes[0];
  const mapUrl = orbitLink(question, map.route.id, '', map.narrator.id);
  const isMulti = allLanes.length >= 3;
  return `<div class="comparison-page">
    ${custom ? '' : `<div class="crumb">${backToChoice(question.id)}${back}</div>`}
    <header class="page-head comparison-head">
      <div>
        <p class="eyebrow">${isMulti ? `${allLanes.length} 轨平行航线对照` : '双线航线对照'}</p>
        <h1>${esc(question.title)}</h1>
      </div>
      ${custom ? '<button type="button" class="secondary" data-action="choose-again">返回生成结果</button>' :
        `<a class="secondary" href="${esc(mapUrl)}">查看答主星系 <span aria-hidden="true">→</span></a>`}
    </header>
    <details class="comparison-atlas star-field">
      <summary>航线图与答主选择 <span>当前对照 ${lanes.length} 条路</span></summary>
      ${isMulti ? `<div class="atlas-lane-bar" role="group" aria-label="自由勾选同屏对照的平行轨道">
        <span class="atlas-lane-label">同屏轨道（已选 ${lanes.length}/${allLanes.length}）：</span>
        <div class="atlas-lane-chips">
          ${allLanes.map(({ route, routeIndex, active: on }) => `<button type="button" class="atlas-lane-chip course-tone-${routeIndex % 4}"
            data-action="compare-toggle-lane" data-route="${esc(route.id)}" aria-pressed="${on ? 'true' : 'false'}">
            <span class="atlas-lane-dot" aria-hidden="true"></span>${esc(route.name)}
          </button>`).join('')}
          ${lanes.length < allLanes.length ? '<button type="button" class="atlas-lane-reset" data-action="compare-all-lanes">全部展开</button>' : ''}
        </div>
      </div>` : ''}
      <div class="atlas-people" data-lanes="${Math.min(lanes.length, 4)}">
        ${lanes.map(({ route, narrator, routeIndex }, index) => `<div class="atlas-person course-tone-${routeIndex % 4}">
          ${planetVisual(planetFor(question, route, undefined, route.narrators.indexOf(narrator)), { size: 'card' })}
          <div>${route.narrators.length > 1 ? `<label for="journey-person-${index}">${esc(route.name)}</label>
            <select id="journey-person-${index}" data-compare-route="${esc(route.id)}">
              ${route.narrators.map(person => `<option value="${esc(person.id)}" ${person === narrator ? 'selected' : ''}>${esc(person.author)}</option>`).join('')}
            </select>` : `<p class="atlas-route">${esc(route.name)}</p><p>${esc(narrator.author)}</p>`}
          </div>
        </div>`).join('')}
      </div>
      <nav class="atlas-nav" aria-label="沿答主航线查看阶段" data-flight-map="compare-${esc(question.id)}-${lanes.length}">
        <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
        <div class="atlas-fork course-layer"><span class="course-origin" data-course-origin aria-hidden="true"></span><span>路口</span></div>
        <div class="atlas-routes course-layer" data-lanes="${Math.min(lanes.length, 4)}" style="--stage-count:${stages.length}">
          ${lanes.map(({ route, narrator, routeIndex }, lane) => `<ol class="atlas-track course-tone-${routeIndex % 4}" aria-label="${esc(route.name)} · ${esc(narrator.author)}">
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
    </details>
    <nav class="phase-tabs" aria-label="阅读阶段">${stages.map((stage, index) =>
      `<button type="button" data-action="compare-stage" data-value="${index}" ${index === current ? 'aria-current="step"' : ''}>${esc(stage.label)}</button>`
    ).join('')}</nav>
    <section id="phase-details" class="phase-section" data-outcome="${active.outcome}" aria-labelledby="journey-stop-${current}">
      <div class="section-head">
        <div><p class="eyebrow">阶段 ${current + 1} / ${stages.length}</p><h2 id="journey-stop-${current}" tabindex="-1">${esc(active.label)}</h2></div>
        ${active.outcome ? '' : `<button type="button" class="secondary" data-action="compare-stage" data-value="${stages.length - 1}">先看后来怎样 <span aria-hidden="true">↓</span></button>`}
      </div>
      <div class="phase-pair" data-lanes="${Math.min(lanes.length, 4)}">
        ${lanes.map(({ route, narrator, outcome, routeIndex }, lane) => {
          const scene = active.scenes[lane];
          const recent = narrator.scenes.at(-1);
          const alt = !scene ? alternativeForGap(route, narrator, active, outcome) : null;
          return `<article class="phase-story surface lane-${routeIndex % 4}">
            <p class="phase-route">${esc(route.name)} <span>· ${esc(narrator.author)}</span></p>
            ${scene ? `<h3>${esc(scene.timeLabel)}</h3>
              <p>${esc(scene.text.split(/\n\s*\n/)[0])}</p>
              <div class="phase-card-foot">
                ${readControl(question, route, narrator, scene, '读完整这一幕', custom)}
                ${sourceLink(scene.evidenceUrl || narrator.sourceUrl, '知乎出处')}
              </div>`
              : `<p class="phase-gap">${active.outcome ? '这位答主未交代后续。' : '这位答主未单独记录这一段。'}</p>
                ${alt ? `<button type="button" class="text-button" data-action="compare-swap-gap" data-route="${esc(route.id)}" data-person="${esc(alt.id)}">换看记录此阶段的「${esc(alt.author)}」→</button>`
                  : (active.outcome && recent ? readControl(question, route, narrator, recent, '读最后一幕', custom) : '')}`}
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
