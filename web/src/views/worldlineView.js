import { backToChoice, esc, sourceLink } from './common.js';
import { comparisonLink, orbitLink } from '../router.js';
import { reading } from '../store.js';
import { compareJourneys } from '../comparison.js';
import { planetFor } from '../planets.js';
import { planetScene } from './planetScene.js';
import { personaOption } from '../flight.js';

function currentComparison(q, route, narrator, scene) {
  const people = new URLSearchParams({ _route: route.id, [route.id]: narrator.id });
  const { stages } = compareJourneys(q, people);
  people.set('_stage', stages.findIndex(stage => stage.scenes.includes(scene)));
  return comparisonLink(q, people);
}

export function worldlineView(q, state, nextQuestion, orbit) {
  const { route, narrator, scene } = reading(q, state);
  const nextScene = narrator.scenes[state.sceneIndex + 1];
  const nextNarrator = route.narrators[state.narratorIndex + 1];
  const otherRoutes = q.routes.filter(item => item.id !== route.id && item.narrators.length);
  const lastFrame = orbit.previous ? reading(q, orbit.previous) : null;
  const previous = lastFrame?.scene ? planetFor(q, lastFrame.route, lastFrame.scene, orbit.previous.narratorIndex) : undefined;
  const compareUrl = nextQuestion && otherRoutes.length && (orbit.comparisonReturn || currentComparison(q, route, narrator, scene));
  const multiName = q.routes.length >= 3 ? `${q.routes.length} 线历程` : '双线历程';
  const backControl = compareUrl ? `<a class="back" href="${esc(compareUrl)}">← ${multiName}</a>`
    : orbit.customCompare ? `<button type="button" class="back" data-action="custom-compare">← ${multiName}</button>`
      : '<button type="button" class="back" data-action="choose-again">← 返回生成结果</button>';
  const primary = nextScene ? `<button class="primary" type="button" data-action="next">下一幕 · ${esc(nextScene.stage)} →</button>`
    : compareUrl ? `<a class="primary" href="${esc(compareUrl)}">回到${multiName} →</a>`
      : nextNarrator ? `<button class="primary" type="button" data-action="next-story">读${esc(nextNarrator.author)}的经历 →</button>` : '';
  const persona = personaOption(orbit.flight.selections);
  const routeTone = Math.max(0, q.routes.indexOf(route)) % 4;
  return `<div class="reader-page">
    <div class="crumb reader-crumb">${nextQuestion ? backToChoice(q.id) : ''}${backControl}<span class="crumb-current">${esc(q.title)}</span></div>
    <div class="reader-layout">
      <aside class="reader-aside">
        ${planetScene(q, route, { scene, person: narrator, memberIndex: state.narratorIndex, previous, travel: orbit.travel, selections: orbit.flight.selections })}
        <nav class="reader-path surface course-tone-${routeTone}" aria-label="这位答主的历程" data-flight-map="read-${esc(q.id)}-${esc(narrator.id)}">
          <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
          <h2 class="course-layer">星球航线</h2>
          <ol class="course-layer">${route.stageLabels.map(stage => {
            const index = narrator.scenes.findIndex(item => item.stage === stage);
            return `<li><button type="button" data-action="jump" data-value="${index}" ${index === state.sceneIndex ? 'aria-current="step"' : ''}
              ${index < 0 ? 'disabled aria-label="' + esc(stage + '，答主未提及') + '"' : ''}>
              <span class="course-node" data-course="read" ${index === state.sceneIndex ? 'data-course-active' : ''} ${index < 0 ? 'data-course-gap' : ''} aria-hidden="true"></span>
              ${esc(stage)}</button></li>`;
          }).join('')}</ol>
        </nav>
      </aside>
      <section class="reader-column">
        <article class="reading-card surface">
          <div class="reading-inner">
            <header class="reader-meta">
              <p class="eyebrow">${esc(route.name)} · ${esc(narrator.author)}</p>
              <span>${state.sceneIndex + 1} / ${narrator.scenes.length}</span>
            </header>
            ${orbit.message ? `<p class="flight-arrival" role="status">${esc(orbit.message)}</p>` : ''}
            <div class="scene-stage">
              <h1 tabindex="-1">${esc(scene.timeLabel)}</h1>
              ${scene.text.split(/\n\s*\n/).map(paragraph => `<p class="story-text">${esc(paragraph)}</p>`).join('')}
            </div>
            <div class="reader-evidence">
              ${scene.evidenceQuote ? `<details><summary>本幕依据</summary><blockquote>${esc(scene.evidenceQuote)}</blockquote></details>` : ''}
              ${sourceLink(scene.evidenceUrl || narrator.sourceUrl, '知乎原回答')}
            </div>
            <div class="reader-controls button-row">
              ${state.sceneIndex ? '<button class="secondary" type="button" data-action="previous">← 上一幕</button>' : ''}
              ${primary}
            </div>
          </div>
          <div class="reader-tools">
            ${otherRoutes.map(other => `<button type="button" class="text-button" data-action="cross" data-value="${esc(other.id)}">跃迁到「${esc(other.name)}」→</button>`).join('')}
            ${orbit.back ? '<button type="button" class="text-button" data-action="flight-return">跳回刚才</button>' : ''}
            ${route.narrators.length > 1 ? `<details><summary>换一位答主</summary><div class="button-row">
              ${route.narrators.map((person, index) => index === state.narratorIndex ? '' :
                `<button type="button" class="secondary" data-action="select-narrator" data-value="${index}">${esc(person.author)}</button>`).join('')}
            </div></details>` : ''}
            ${nextQuestion ? `<a class="back" href="${esc(orbitLink(q, route.id, '', narrator.id))}">星系图</a>
              <button type="button" class="text-button" data-action="share">分享问题</button>` : ''}
          </div>
        </article>
        ${!nextScene && (narrator.followUp || q.followUp || nextQuestion) ? `<section class="afterword surface" aria-label="读完之后">
          ${narrator.followUp ? `<details><summary>知乎评论里的另一种看法</summary><blockquote>${esc(narrator.followUp.quote)}</blockquote><p>${esc(narrator.followUp.question)}</p></details>` : ''}
          ${q.followUp ? `<p>${esc(q.followUp)}</p>` : ''}
          <p class="afterword-persona"><strong>刘看山（${esc(persona.label)}）：</strong>「${esc(persona.note)}」</p>
          ${orbit.journal && orbit.flight.completed.length === 2 ? `<form id="flight-note-form" class="flight-note-form">
            <label class="field">给这次阅读留个笔记<textarea name="note" rows="2" maxlength="160">${esc(orbit.flight.note)}</textarea></label>
            <div class="button-row"><button class="secondary" type="submit">保存笔记</button><span role="status"></span></div>
          </form>` : ''}
          ${nextQuestion ? `<a class="back" href="${comparisonLink(nextQuestion)}">下一个路口 · ${esc(nextQuestion.title)} →</a>` : ''}
        </section>` : ''}
      </section>
    </div>
  </div>`;
}
