import { esc, sourceLink, back, kanshanImg } from './common.js';
import { questionLink } from '../router.js';
import { reading } from '../store.js';
import { branchMeta, divergenceNumber } from './divergence.js';

export function worldlineView(q, state, nextQuestion) {
  const { route, narrator, scene } = reading(q, state);
  const routeIndex = Math.max(0, q.routes.findIndex(item => item.id === route.id));
  const meta = branchMeta(routeIndex);
  const divValue = divergenceNumber(q, routeIndex, state.narratorIndex, state.sceneIndex);
  const last = state.sceneIndex + 1 === narrator.scenes.length;
  const hasNext = state.narratorIndex + 1 < route.narrators.length;

  const timeline = route.stageLabels.map(stage => {
    const index = narrator.scenes.findIndex(item => item.stage === stage);
    return `<button class="timeline-node" data-action="jump" data-value="${index}" ${index < 0 ? 'disabled title="这位亲历者未提及此节点"' : ''}
      ${index === state.sceneIndex ? 'aria-current="step"' : ''}><span class="timeline-dot" aria-hidden="true"></span><span>${esc(stage)}</span></button>`;
  }).join('');

  const otherRoutes = q.routes.map((other, idx) => ({ other, idx })).filter(item => item.other.id !== route.id);
  const parallelBar = otherRoutes.map(({ other, idx }) => {
    const otherMeta = branchMeta(idx);
    return `<div class="parallel-ghost">
      <span>平行世界线对照：${otherMeta.symbol} · ${esc(other.name)}</span>
      <button class="ghost-jump ghost-jump--${otherMeta.tone}" data-action="cross" data-value="${esc(other.id)}">⇄ 切去${esc(other.name)}看看</button>
    </div>`;
  }).join('');

  const crosses = otherRoutes.map(({ other, idx }) => {
    const otherMeta = branchMeta(idx);
    return `<button class="secondary secondary--${otherMeta.tone} cross-action" data-action="cross" data-value="${esc(other.id)}">⇄ 切到${esc(other.name)}</button>`;
  }).join('');

  const narratorChips = route.narrators.length > 1 ? `<div class="narrator-tabs" role="group" aria-label="切换同世界线亲历者">
    ${route.narrators.map((person, idx) => `<button class="narrator-chip" data-action="select-narrator" data-value="${idx}" aria-pressed="${idx === state.narratorIndex ? 'true' : 'false'}">${esc(person.author)}</button>`).join('')}
  </div>` : '';

  const narratorSteps = route.narrators.length > 1 ? `<div class="narrator-controls" aria-label="同路讲述者顺序切换">
    <span>同路第 ${state.narratorIndex + 1} / ${route.narrators.length} 位</span>
    ${state.narratorIndex > 0 ? '<button class="text-button" data-action="previous-narrator">上一位</button>' : ''}
    ${hasNext ? '<button class="text-button" data-action="same-route">下一位</button>' : ''}
  </div>` : '';

  const compare = hasNext ? `${narrator.transitionHook ? `<p class="hook">${esc(narrator.transitionHook)}</p>` : ''}<button class="primary${meta.tone === 'beta' ? ' primary--beta' : ''}" data-action="next-story">${esc(route.switchLabel)}</button>` : '';

  const followUp = narrator.followUp ? `<aside class="follow-up" aria-label="读后追问">
    <p><b>知乎评论里的另一重声音</b></p>
    <p>有读者在评论区提到：<q>${esc(narrator.followUp.quote)}</q></p>
    <p>${esc(narrator.followUp.question)}</p>
  </aside>` : '';

  return `<div class="reading-wrap">
    <div class="crumb">
      ${back}
      <span aria-hidden="true">/</span>
      <button class="back crumb-back" data-action="choose-again" aria-label="回到本题岔路口：${esc(q.title)}">${esc(q.title)}</button>
    </div>

    <article class="reading-paper reading-paper--${meta.tone}">
      <div class="reader-telemetry">
        <span class="worldline-pill worldline-pill--${meta.tone}">${meta.symbol} · ${esc(route.actionLabel)}</span>
        <span class="reader-meta-right">
          <span>世界线 ${divValue}</span>
          <span>·</span>
          <span>第 ${state.sceneIndex + 1} / ${narrator.scenes.length} 幕</span>
        </span>
      </div>

      <div class="worldline-rail">
        <div class="rail-head">
          <span>时间轴节点</span>
          <span>当前：${esc(scene.stage || '阅读中')}</span>
        </div>
        <div class="timeline" aria-label="时间节点">${timeline}</div>
        ${parallelBar}
      </div>

      <div class="narrator-bar">
        <div>
          <p class="byline">亲历者 <b>${esc(narrator.author)}</b> ${narrator.badge ? `<span class="narrator-badge">· ${esc(narrator.badge)}</span>` : ''}</p>
          ${narratorSteps}
        </div>
        ${narratorChips}
      </div>

      <div class="scene-stage">
        ${scene.stage ? `<p class="scene-stage-tag">${esc(scene.stage)}</p>` : ''}
        <h1 class="time">${esc(scene.timeLabel)}</h1>
        <p class="story-text">${esc(scene.text)}</p>
      </div>

      <div class="evidence">
        <div class="evidence-head">
          <span class="zhihu-seal"><span class="zhihu-seal-dot" aria-hidden="true"></span>知乎真实亲历溯源</span>
          ${sourceLink(scene.evidenceUrl || narrator.sourceUrl, '查看知乎原回答')}
        </div>
        ${scene.evidenceQuote ? `<details><summary>展开本幕中文原句依据</summary>
          <blockquote>${esc(scene.evidenceQuote)}</blockquote>
          <p>${esc(narrator.sourceNote || narrator.sourceTitle)} 可在知乎出处页搜索这段原句核验。</p>
        </details>` : ''}
      </div>

      <div class="reader-controls">
        <button class="secondary" data-action="previous" ${state.sceneIndex === 0 ? 'disabled' : ''}>← 上一幕</button>
        ${last ? '' : `<button class="primary${meta.tone === 'beta' ? ' primary--beta' : ''}" data-action="next">后来呢 →</button>`}
        ${crosses}
      </div>
    </article>

    ${last ? `<section class="afterword" aria-label="读完之后">
      ${compare ? `<div class="afterword-kanshan">
        <div class="kanshan-card">
          <div class="kanshan-avatar">${kanshanImg('sway', '刘看山追问搭子')}</div>
          <div class="kanshan-body">
            <div class="kanshan-header"><span class="kanshan-name">刘看山</span><span class="kanshan-role">同路对照</span></div>
            ${compare}
          </div>
        </div>
      </div>` : ''}
      ${followUp}
      ${q.followUp ? `<p><b>值得再问</b>　${esc(q.followUp)}</p>` : ''}
      ${nextQuestion ? `<div class="continue">
        <a href="${questionLink(nextQuestion.id)}"><small>下一组平行世界线</small>${esc(nextQuestion.title)}</a>
        <button class="secondary secondary--alpha" data-action="share">发给朋友选</button>
      </div>` : ''}
    </section>` : ''}
  </div>`;
}
