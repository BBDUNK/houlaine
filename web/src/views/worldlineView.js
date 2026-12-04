import { esc, sourceLink, back } from './common.js';
import { questionLink } from '../router.js';
import { reading } from '../store.js';

export function worldlineView(q, state, nextQuestion) {
  const { route, narrator, scene } = reading(q, state);
  const last = state.sceneIndex + 1 === narrator.scenes.length;
  const hasNext = state.narratorIndex + 1 < route.narrators.length;
  const timeline = route.stageLabels.map(stage => {
    const index = narrator.scenes.findIndex(item => item.stage === stage);
    return `<button class="secondary" data-action="jump" data-value="${index}" ${index < 0 ? 'disabled title="这位讲述者没有讲到此节点"' : ''}
      ${index === state.sceneIndex ? 'aria-current="step"' : ''}>${esc(stage)}</button>`;
  }).join('');
  const crosses = q.routes.filter(other => other.id !== route.id).map(other => `<button class="secondary" data-action="cross" data-value="${esc(other.id)}">切到${esc(other.name)}</button>`).join('');
  const compare = hasNext ? `${narrator.transitionHook ? `<p class="hook">${esc(narrator.transitionHook)}</p>` : ''}<button class="primary" data-action="next-story">${esc(route.switchLabel)}</button>` : '';
  const followUp = narrator.followUp ? `<aside class="follow-up" aria-label="读后追问">
    <p><b>评论里的另一条路</b></p>
    <p>有读者在知乎评论里提到：<q>${esc(narrator.followUp.quote)}</q></p>
    <p>${esc(narrator.followUp.question)}</p>
  </aside>` : '';
  const narrators = route.narrators.length > 1 ? `<div class="narrator-controls" aria-label="同路讲述者">
    <span>第 ${state.narratorIndex + 1} / ${route.narrators.length} 位</span>
    ${state.narratorIndex > 0 ? '<button class="text-button" data-action="previous-narrator">同路上一位</button>' : ''}
    ${hasNext ? '<button class="text-button" data-action="same-route">同路下一位</button>' : ''}
  </div>` : '';
  return `<div class="reading-wrap"><div class="crumb">${back}<span aria-hidden="true">/</span>
    <button class="back crumb-back" data-action="choose-again" aria-label="回到本题选路：${esc(q.title)}">${esc(q.title)}</button>
  </div>
    <article class="reading-paper">
      <div class="reader-top"><span>${esc(route.actionLabel)}</span><span>${state.sceneIndex + 1} / ${narrator.scenes.length}</span></div>
      <div class="timeline" aria-label="时间节点">${timeline}</div>
      <p class="byline">讲述者 <b>${esc(narrator.author)}</b> ${narrator.badge ? `<span>· ${esc(narrator.badge)}</span>` : ''}</p>
      ${narrators}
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
        ${crosses}
      </div>
    </article>
    ${last ? `<section class="afterword" aria-label="读完之后">${compare}${followUp}
      ${q.followUp ? `<p><b>值得再问</b>　${esc(q.followUp)}</p>` : ''}
      ${nextQuestion ? `<div class="continue"><a href="${questionLink(nextQuestion.id)}"><small>下一条世界线</small>${esc(nextQuestion.title)}</a>
      <button class="secondary" data-action="share">发给朋友选</button></div>` : ''}</section>` : ''}
    </div>`;
}
