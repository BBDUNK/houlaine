import { esc, topic, sourceLink, back } from './common.js';
import { questionLink } from '../router.js';
import { reading } from '../store.js';

export function storyView(q, state, nextQuestion) {
  const { route, narrator, scene } = reading(q, state);
  const last = state.sceneIndex + 1 === narrator.scenes.length;
  const hasNext = state.narratorIndex + 1 < route.narrators.length;
  const progress = narrator.scenes.map((_, i) => `<i class="${i <= state.sceneIndex ? 'filled' : ''}"></i>`).join('');
  const compare = hasNext ? `<p class="hook">${esc(narrator.transitionHook)}</p><button class="primary" data-action="same-route">${esc(route.switchLabel)}</button>` : '';
  return `<div class="reading-wrap"><div class="crumb">${back}<span>/</span>${esc(topic(q))}</div>
    <article class="reading-paper">
      <div class="reader-top"><span>${esc(route.actionLabel)}</span><span>${state.sceneIndex + 1} / ${narrator.scenes.length}</span></div>
      <div class="track" aria-hidden="true">${progress}</div>
      <p class="byline">讲述者 <b>${esc(narrator.author)}</b></p>
      <h1 class="time">${esc(scene.timeLabel)}</h1>
      <p class="story-text">${esc(scene.text)}</p>
      <div class="evidence">
        ${sourceLink(scene.evidenceUrl || narrator.sourceUrl, '查看出处')}
        ${scene.evidenceQuote ? `<details><summary>本幕依据</summary>
          <blockquote>${esc(scene.evidenceQuote)}</blockquote>
          <p>${esc(narrator.sourceNote || narrator.sourceTitle)} 可在出处页搜索这段短句。</p>
        </details>` : ''}
      </div>
      <div class="reader-controls"><button class="secondary" data-action="previous" ${state.sceneIndex === 0 ? 'disabled' : ''}>上一幕</button>
        ${last ? '' : '<button class="primary" data-action="next">后来呢</button>'}
        <button class="text-button" data-action="choose-again">换一条路</button>
      </div>
    </article>
    ${last ? `<section class="afterword" aria-label="读完之后">${compare}
      <div class="continue"><a href="${questionLink(nextQuestion.id)}"><small>下一道题</small>${esc(nextQuestion.title)}</a>
      <button class="secondary" data-action="share">发给朋友选</button></div></section>` : ''}
    </div>`;
}
