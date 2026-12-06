import { backToChoice, esc, sourceLink } from './common.js';
import { comparisonLink, orbitLink } from '../router.js';
import { reading } from '../store.js';
import { compareJourneys } from '../comparison.js';
import { planetFor } from '../planets.js';
import { planetScene } from './planetScene.js';

function currentComparison(q, route, narrator, scene) {
  const people = new URLSearchParams({ _route: route.id, [route.id]: narrator.id });
  const { stages } = compareJourneys(q, people);
  people.set('_stage', stages.findIndex(stage => stage.scenes.includes(scene)));
  return comparisonLink(q, people);
}

export function worldlineView(q, state, orbit) {
  const { route, narrator, scene } = reading(q, state);
  const nextNarrator = route.narrators[state.narratorIndex + 1];
  const canCompare = orbit.journey && q.routes.some(item => item.id !== route.id && item.narrators.length);
  const lastFrame = orbit.previous ? reading(q, orbit.previous) : null;
  const previous = lastFrame?.scene ? planetFor(q, lastFrame.route, lastFrame.scene, orbit.previous.narratorIndex) : undefined;
  const compareUrl = canCompare && (orbit.comparisonReturn || currentComparison(q, route, narrator, scene));
  const multiName = q.routes.length >= 3 ? `${q.routes.length} 线历程` : '双线历程';
  const backControl = compareUrl ? `<a class="back" href="${esc(compareUrl)}">← ${multiName}</a>`
    : orbit.customCompare ? `<button type="button" class="back" data-action="custom-compare">← ${multiName}</button>`
      : orbit.journey ? '' : '<button type="button" class="back" data-action="choose-again">← 返回生成结果</button>';
  const evidence = narrator.scenes.filter(item => item.evidenceQuote);
  const sources = [...new Set([narrator.sourceUrl, ...narrator.scenes.map(item => item.evidenceUrl)].filter(Boolean))];
  return `<div class="reader-page">
    <div class="crumb reader-crumb">${orbit.journey ? backToChoice(q.id) : ''}${backControl}<span class="crumb-current">${esc(q.title)}</span></div>
    <div class="reader-layout">
      <aside class="reader-aside">
        ${planetScene(q, route, { scene: narrator.scenes[0], stageLabel: '完整经历', person: narrator, memberIndex: state.narratorIndex, previous, travel: orbit.travel, selections: orbit.flight.selections })}
      </aside>
      <section class="reader-column">
        <article class="reading-card surface">
          <div class="reading-inner">
            <header class="reader-meta">
              <p class="eyebrow">${esc(route.name)} · ${esc(narrator.author)}</p>
            </header>
            ${orbit.message ? `<p class="flight-arrival" role="status">${esc(orbit.message)}</p>` : ''}
            <div class="scene-stage">
              <h1 tabindex="-1">${esc(narrator.author)}的经历</h1>
              ${narrator.scenes.flatMap(item => item.text.split(/\n\s*\n/)).map(paragraph => `<p class="story-text">${esc(paragraph)}</p>`).join('')}
            </div>
            <div class="reader-evidence">
              ${evidence.length ? `<details><summary>原文依据</summary>${evidence.map(item => `<blockquote>${esc(item.evidenceQuote)}</blockquote>`).join('')}</details>` : ''}
              ${sources.map((url, index) => sourceLink(url, index ? `知乎原回答 ${index + 1}` : '知乎原回答')).join('')}
            </div>
          </div>
          <div class="reader-tools">
            ${orbit.back ? '<button type="button" class="text-button" data-action="flight-return">跳回刚才</button>' : ''}
            ${route.narrators.length > 1 ? `<details><summary>换一位答主</summary><div class="button-row">
              ${route.narrators.map((person, index) => index === state.narratorIndex ? '' :
                `<button type="button" class="secondary" data-action="select-narrator" data-value="${index}">${esc(person.author)}</button>`).join('')}
            </div></details>` : ''}
            ${nextNarrator ? `<button class="text-button" type="button" data-action="next-story">读${esc(nextNarrator.author)}的经历 →</button>` : ''}
            ${orbit.journey ? `<a class="back" href="${esc(orbitLink(q, route.id, '', narrator.id))}">答主星系图</a>
              <button type="button" class="text-button" data-action="share">分享问题</button>` : ''}
          </div>
        </article>
        ${orbit.journal ? `<section class="afterword surface" aria-label="阅读笔记" ${orbit.flight.completed.length !== 2 ? 'hidden' : ''}>
          <form id="flight-note-form" class="flight-note-form">
            <label class="field">给这次阅读留个笔记<textarea name="note" rows="2" maxlength="160">${esc(orbit.flight.note)}</textarea></label>
            <div class="button-row"><button class="secondary" type="submit">保存笔记</button><span role="status"></span></div>
          </form>
        </section>` : ''}
      </section>
    </div>
  </div>`;
}
