import { back, esc, kanshanImg, paragraphs, sourceLink } from './common.js';
import { alternativeForGap, compareJourneys } from '../comparison.js';
import { questionLink } from '../router.js';

function narratorCard(route, narrator, scene, stageObj, laneIdx, outcomeLabel, isPicked) {
  const tone = laneIdx === 0 ? 'a' : 'b';
  const initial = Array.from(narrator.author || '知')[0] || '知';

  if (!scene) {
    const alt = alternativeForGap(route, narrator, stageObj, outcomeLabel);
    return `<article class="stage-card stage-card--gap stage-card--${tone}${isPicked ? ' is-picked' : ''}">
      <div class="stage-card-head">
        <span class="mini-avatar mini-avatar--${tone}" aria-hidden="true">${esc(initial)}</span>
        <div class="author-meta">
          <strong>${esc(narrator.author)}</strong>
          <span>${esc(route.name)}</span>
        </div>
      </div>
      <p class="gap-note">${esc(narrator.author)} 在原回答中未单独讲述「${esc(stageObj.label)}」这一阶段。</p>
      ${alt ? `<button type="button" class="gap-swap-btn" data-action="theater-narrator" data-route="${esc(route.id)}" data-person="${esc(alt.id)}">换看同路记录此阶段的「${esc(alt.author)}」→</button>` : ''}
    </article>`;
  }

  return `<article class="stage-card stage-card--${tone}${isPicked ? ' is-picked' : ''}">
    <div class="stage-card-head">
      <span class="mini-avatar mini-avatar--${tone}" aria-hidden="true">${esc(initial)}</span>
      <div class="author-meta">
        <strong>${esc(narrator.author)}</strong>
        ${narrator.badge ? `<span>${esc(narrator.badge)}</span>` : `<span>${esc(route.name)}</span>`}
      </div>
      <span class="time-pill time-pill--${tone}">${esc(scene.timeLabel)}</span>
    </div>
    <div class="stage-card-body">${paragraphs(scene.text, 'stage-prose')}</div>
    <div class="stage-card-foot">
      ${scene.evidenceQuote ? `<details class="quote-drawer">
        <summary>知乎中文原句依据</summary>
        <blockquote>${esc(scene.evidenceQuote)}</blockquote>
        <p>${esc(narrator.sourceNote || narrator.sourceTitle)}</p>
      </details>` : ''}
      ${sourceLink(scene.evidenceUrl || narrator.sourceUrl, '查看知乎原回答')}
    </div>
  </article>`;
}

export function theaterTimelineHtml(question, params, { mobileLane = 'both', pickedRoute = null } = {}) {
  const { lanes, stages } = compareJourneys(question, params);
  const canSwapPair = lanes.some(({ route }) => route.narrators.length > 1);
  const followUps = lanes
    .filter(({ narrator }) => narrator.followUp)
    .map(({ route, narrator }, i) => ({ route, narrator, tone: i === 0 ? 'a' : 'b' }));

  const swapHint = lanes.find(({ route }) => route.narrators.length > 1);
  const kanshanInsight = swapHint
    ? `同一条路上，不同人的际遇可能完全相反。点下方按钮，可以立刻换另一对知乎亲历者重新对照「${esc(question.title)}」。`
    : `你已经完整对照了这两条平行世界线。如果心里有了自己的具体处境，可以让 AI 实时检索知乎为你编织专属对照。`;

  return `<div class="timeline-theater" data-mobile-lane="${esc(mobileLane)}">
    ${stages.map((stageObj, idx) => `
      <section class="stage-row${stageObj.outcome ? ' stage-row--outcome' : ''}" id="stage-row-${idx}" aria-labelledby="stage-title-${idx}">
        <div class="stage-spine">
          <span class="spine-index" aria-hidden="true">${String(idx + 1).padStart(2, '0')}</span>
          <h2 id="stage-title-${idx}">${esc(stageObj.label)}</h2>
          ${stageObj.outcome ? '<span class="outcome-tag">平行结局对照</span>' : ''}
        </div>
        <div class="stage-pair">
          ${lanes.map(({ route, narrator, outcome }, laneIdx) =>
            `<div class="stage-col stage-col--${laneIdx === 0 ? 'a' : 'b'}">
              ${narratorCard(route, narrator, stageObj.scenes[laneIdx], stageObj, laneIdx, outcome, pickedRoute === route.id)}
            </div>`
          ).join('')}
        </div>
      </section>
    `).join('')}

    <section class="theater-reflection" aria-label="延伸追问与伴读">
      ${followUps.length ? `<div class="followup-grid">${followUps.map(({ route, narrator, tone }) => `
        <aside class="followup-card followup-card--${tone}">
          <span class="followup-kicker">知乎评论区的另一重声音 · ${esc(route.name)}</span>
          <blockquote>「${esc(narrator.followUp.quote)}」</blockquote>
          <p>${esc(narrator.followUp.question)}</p>
        </aside>
      `).join('')}</div>` : ''}

      ${question.followUp ? `<p class="question-followup"><strong>值得再问：</strong>${esc(question.followUp)}</p>` : ''}

      <aside class="kanshan-insight">
        <div class="kanshan-avatar">${kanshanImg(canSwapPair ? 'sway' : 'idle', '刘看山伴读')}</div>
        <div class="kanshan-insight-body">
          <div class="kanshan-insight-head">
            <strong>刘看山</strong>
            <span class="role-tag">平行对照伴读</span>
          </div>
          <p>${kanshanInsight}</p>
          <div class="insight-actions">
            ${canSwapPair ? '<button type="button" class="primary" data-action="theater-next-pair">换一对亲历者再对照</button>' : ''}
            <button type="button" class="secondary" data-action="share">发给朋友盲选</button>
            <a class="secondary" href="#/custom">问我自己的两难问题 →</a>
          </div>
        </div>
      </aside>
    </section>
  </div>`;
}

export function theaterView(question, params, {
  nextQuestion = null,
  blindPick = false,
  pickedRoute = null,
  mobileLane = 'both',
  customMeta = null
} = {}) {
  const { lanes, stages } = compareJourneys(question, params);
  const canSwapPair = lanes.some(({ route }) => route.narrators.length > 1);

  return `<div class="theater-page">
    <div class="theater-crumb">
      ${customMeta ? '<a class="back" href="#/custom">← 返回专属提问</a>' : back}
      <div class="crumb-actions">
        ${customMeta ? `<span class="pill-tag pill-tag--blue">${esc(customMeta.modeLabel)}</span><button type="button" class="text-button" data-action="new-question">再问一个问题</button>` : ''}
        ${!customMeta ? '<button type="button" class="secondary secondary--sm" data-action="share">发给朋友盲选</button>' : ''}
      </div>
    </div>

    <header class="theater-header">
      <span class="pill-tag">${esc(question.tag)}</span>
      <h1>${esc(question.title)}</h1>
      <p class="theater-premise">${esc(question.premise)}</p>
    </header>

    ${blindPick ? `<section class="blind-pick-card" aria-labelledby="blind-pick-title">
      <div class="blind-pick-head">
        <div class="kanshan-avatar">${kanshanImg('idle', '刘看山')}</div>
        <div>
          <p class="hero-kicker">朋友发来的盲选挑战</p>
          <h2 id="blind-pick-title">如果此刻由你决定，你会先走哪一条路？</h2>
          <p class="section-desc">先凭直觉选一边，再原地揭晓两条平行世界线的完整对照。</p>
        </div>
      </div>
      <div class="blind-choices">
        ${lanes.map(({ route }, i) => `<button type="button" class="blind-choice blind-choice--${i === 0 ? 'a' : 'b'}" data-action="blind-pick" data-route="${esc(route.id)}">
          <span class="blind-choice-tag">${i === 0 ? '选择 A' : '选择 B'} · ${route.narrators.length} 位亲历者</span>
          <strong>${esc(route.actionLabel)}</strong>
          <span>先看这一边 →</span>
        </button>`).join('')}
      </div>
      <button type="button" class="text-button blind-skip" data-action="blind-skip">直接展开双线对照</button>
    </section>` : `
    <div class="theater-sticky-bar">
      <div class="lane-selectors">
        ${lanes.map(({ route, narrator }, laneIdx) => {
          const tone = laneIdx === 0 ? 'a' : 'b';
          return `<div class="lane-selector lane-selector--${tone}">
            <div class="lane-selector-top">
              <span class="lane-dot lane-dot--${tone}" aria-hidden="true"></span>
              <strong>${esc(route.name)}</strong>
              ${pickedRoute === route.id ? '<span class="picked-badge">你的直觉选择</span>' : ''}
            </div>
            ${route.narrators.length > 1 ? `<div class="narrator-pills" role="group" aria-label="选择${esc(route.name)}亲历者">
              ${route.narrators.map(person => `<button type="button" class="narrator-pill narrator-pill--${tone}" data-action="theater-narrator" data-route="${esc(route.id)}" data-person="${esc(person.id)}" aria-pressed="${person.id === narrator.id ? 'true' : 'false'}">${esc(person.author)}</button>`).join('')}
            </div>` : `<span class="single-narrator">亲历者：${esc(narrator.author)}</span>`}
          </div>`;
        }).join('')}
      </div>

      <div class="stage-jump-bar">
        <div class="stage-anchors" role="navigation" aria-label="时间阶段快速跳转">
          ${stages.map((s, idx) => `<button type="button" class="stage-anchor${s.outcome ? ' stage-anchor--outcome' : ''}" data-action="scroll-stage" data-value="${idx}">${esc(s.label)}</button>`).join('')}
        </div>
        <div class="bar-utilities">
          ${canSwapPair ? '<button type="button" class="text-button" data-action="theater-next-pair">⇄ 换一对亲历者</button>' : ''}
          <div class="mobile-lane-switch" role="group" aria-label="手机阅读视角">
            <button type="button" data-action="mobile-lane" data-value="both" aria-pressed="${mobileLane === 'both' ? 'true' : 'false'}">对照</button>
            <button type="button" data-action="mobile-lane" data-value="a" aria-pressed="${mobileLane === 'a' ? 'true' : 'false'}">左线</button>
            <button type="button" data-action="mobile-lane" data-value="b" aria-pressed="${mobileLane === 'b' ? 'true' : 'false'}">右线</button>
          </div>
        </div>
      </div>
    </div>

    <div id="theater-timeline-host">${theaterTimelineHtml(question, params, { mobileLane, pickedRoute })}</div>

    ${nextQuestion ? `<nav class="next-worldline-bar" aria-label="下一组平行世界线">
      <div>
        <span class="meta-text">继续探索下一组平行世界线</span>
        <a href="${questionLink(nextQuestion.id)}">${esc(nextQuestion.title)} →</a>
      </div>
      <a class="secondary" href="${questionLink(nextQuestion.id)}">去对照</a>
    </nav>` : ''}
    `}
  </div>`;
}
