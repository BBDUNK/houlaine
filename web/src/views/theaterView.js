import { back, esc, kanshanAvatar, paragraphs, sourceLink } from './common.js';
import { alternativeForGap, compareJourneys } from '../comparison.js';
import { questionLink } from '../router.js';
import { personaInfo, theaterCompanionNote } from '../domain/kanshan.js';

function narratorCard(route, narrator, scene, stageObj, tone, outcomeLabel, isPicked) {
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
        <summary><span>查看中文原句依据</span></summary>
        <div class="quote-popover">
          <blockquote>${esc(scene.evidenceQuote)}</blockquote>
          <p>${esc(narrator.sourceNote || narrator.sourceTitle)}</p>
        </div>
      </details>` : '<span></span>'}
      ${sourceLink(scene.evidenceUrl || narrator.sourceUrl, '知乎原回答')}
    </div>
  </article>`;
}

export function theaterTimelineHtml(question, params, { mobileLane = 'all', pickedRoute = null, kanshan = null } = {}) {
  const { lanes, stages } = compareJourneys(question, params);
  const laneCount = lanes.length;
  const canSwapPair = lanes.some(({ route }) => route.narrators.length > 1);
  const followUps = lanes
    .filter(({ narrator }) => narrator.followUp)
    .map(({ route, narrator, tone }) => ({ route, narrator, tone }));

  const pickedRouteObj = pickedRoute ? question.routes.find(r => r.id === pickedRoute) : null;
  const persona = personaInfo(kanshan);
  const insightText = theaterCompanionNote(kanshan, question, pickedRouteObj, canSwapPair);

  return `<div class="timeline-theater timeline-theater--cols-${Math.min(laneCount, 4)}" data-mobile-lane="${esc(mobileLane)}">
    ${stages.map((stageObj, idx) => `
      <section class="stage-row${stageObj.outcome ? ' stage-row--outcome' : ''}" id="stage-row-${idx}" data-stage-index="${idx}" aria-labelledby="stage-title-${idx}">
        <div class="stage-spine">
          <span class="spine-index" aria-hidden="true">${String(idx + 1).padStart(2, '0')}</span>
          <h2 id="stage-title-${idx}">${esc(stageObj.label)}</h2>
          ${stageObj.outcome ? '<span class="outcome-tag">后来怎样 · 平行结局</span>' : ''}
        </div>
        <div class="stage-pair stage-pair--cols-${Math.min(laneCount, 4)}">
          ${lanes.map(({ route, narrator, outcome, tone }, laneIdx) =>
            `<div class="stage-col stage-col--${tone}${mobileLane !== 'all' && mobileLane !== route.id ? ' is-mobile-hidden' : ''}" data-lane-id="${esc(route.id)}">
              <div class="mobile-lane-banner mobile-lane-banner--${tone}">
                <span class="lane-dot lane-dot--${tone}" aria-hidden="true"></span>
                <span>${esc(route.name)}</span>
                ${laneIdx > 0 ? '<span class="mobile-vs-tag">同阶段平行对照</span>' : ''}
              </div>
              ${narratorCard(route, narrator, stageObj.scenes[laneIdx], stageObj, tone, outcome, pickedRoute === route.id)}
            </div>`
          ).join('')}
        </div>
      </section>
    `).join('')}

    <section class="theater-reflection" aria-label="延伸追问与伴读">
      ${followUps.length ? `<div class="followup-grid followup-grid--${Math.min(followUps.length, 3)}">${followUps.map(({ route, narrator, tone }) => `
        <aside class="followup-card followup-card--${tone}">
          <span class="followup-kicker">知乎评论区的另一重声音 · ${esc(route.name)}</span>
          <blockquote>「${esc(narrator.followUp.quote)}」</blockquote>
          <p>${esc(narrator.followUp.question)}</p>
        </aside>
      `).join('')}</div>` : ''}

      ${question.followUp ? `<p class="question-followup"><strong>值得再问：</strong>${esc(question.followUp)}</p>` : ''}

      <aside class="kanshan-insight">
        <a href="#/kanshan" class="insight-avatar-link" title="去定制刘看山">
          ${kanshanAvatar(kanshan, { size: 'md', animatedPose: canSwapPair ? 'sway' : 'idle', alt: '刘看山伴读' })}
        </a>
        <div class="kanshan-insight-body">
          <div class="kanshan-insight-head">
            <strong>刘看山</strong>
            <span class="role-tag">${esc(persona.label)}</span>
            <a href="#/kanshan" class="meta-link">换装/换性格</a>
          </div>
          <p>${esc(insightText)}</p>
          <div class="insight-actions">
            ${canSwapPair ? '<button type="button" class="primary" data-action="theater-next-pair">⇄ 换一组亲历者再对照</button>' : ''}
            <button type="button" class="secondary" data-action="share">发给朋友盲选</button>
            <button type="button" class="secondary" data-action="share-exact">复制当前对照链接</button>
            <a class="secondary" href="#/custom">问我自己的岔路口 →</a>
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
  mobileLane = 'all',
  customMeta = null,
  kanshan = null
} = {}) {
  const { lanes, allLanes, stages } = compareJourneys(question, params);
  const canSwapPair = lanes.some(({ route }) => route.narrators.length > 1);
  const isMulti = allLanes.length >= 3;

  return `<div class="theater-page">
    <div class="theater-crumb">
      ${customMeta ? '<a class="back" href="#/custom">← 返回专属提问</a>' : back}
      <div class="crumb-actions">
        ${customMeta ? `<span class="pill-tag pill-tag--blue">${esc(customMeta.modeLabel)}</span><button type="button" class="text-button" data-action="new-question">再问一个问题</button>` : ''}
        ${!customMeta ? '<button type="button" class="secondary secondary--sm" data-action="share-exact">复制当前对照</button><button type="button" class="secondary secondary--sm" data-action="share">发给朋友盲选</button>' : ''}
      </div>
    </div>

    <header class="theater-header">
      <div class="card-badges">
        <span class="pill-tag">${esc(question.tag)}</span>
        ${isMulti ? `<span class="thread-badge thread-badge--${allLanes.length >= 4 ? 'quad' : 'tri'}">${allLanes.length} 条平行世界线 · 支持自由勾选同屏对照</span>` : ''}
      </div>
      <h1>${esc(question.title)}</h1>
      <p class="theater-premise">${esc(question.premise)}</p>

      ${!blindPick ? `<div class="stance-strip" role="group" aria-label="轻表态：如果此刻由你决定">
        <span class="stance-label">如果此刻由你决定：</span>
        <div class="stance-pills">
          ${allLanes.map(({ route, tone }) => `<button type="button" class="stance-pill stance-pill--${tone}" data-action="stance-pick" data-route="${esc(route.id)}" aria-pressed="${pickedRoute === route.id ? 'true' : 'false'}">${esc(route.name)}</button>`).join('')}
        </div>
        ${pickedRoute ? '<span class="stance-hint">已标记你的直觉，底部刘看山已生成针对性反方提醒</span>' : '<span class="stance-hint">轻点表态（不挡阅读），解锁刘看山反方提醒</span>'}
      </div>` : ''}
    </header>

    ${blindPick ? `<section class="blind-pick-card" aria-labelledby="blind-pick-title">
      <div class="blind-pick-head">
        ${kanshanAvatar(kanshan, { size: 'md', animatedPose: 'idle', alt: '刘看山' })}
        <div>
          <p class="hero-kicker">朋友发来的盲选挑战</p>
          <h2 id="blind-pick-title">如果此刻由你决定，你会先走哪一条路？</h2>
          <p class="section-desc">先凭直觉选一边，再原地揭晓全部 ${allLanes.length} 条平行世界线的完整对照。</p>
        </div>
      </div>
      <div class="blind-choices blind-choices--${Math.min(allLanes.length, 4)}">
        ${allLanes.map(({ route, tone }, i) => `<button type="button" class="blind-choice blind-choice--${tone}" data-action="blind-pick" data-route="${esc(route.id)}">
          <span class="blind-choice-tag">轨道 ${String.fromCharCode(65 + i)} · ${route.narrators.length} 位亲历者</span>
          <strong>${esc(route.actionLabel)}</strong>
          <span>先看这一边 →</span>
        </button>`).join('')}
      </div>
      <button type="button" class="text-button blind-skip" data-action="blind-skip">直接展开全线对照</button>
    </section>` : `
    <div class="theater-sticky-bar" id="theater-sticky-bar">
      ${isMulti ? `<div class="multilane-toggle-bar" role="group" aria-label="勾选要同屏对照的平行世界线">
        <span class="multilane-label">同屏对照轨道（已选 ${lanes.length}/${allLanes.length}）：</span>
        <div class="multilane-chips">
          ${allLanes.map(({ route, tone, active }) => `<button type="button" class="lane-toggle-chip lane-toggle-chip--${tone}" data-action="toggle-lane" data-route="${esc(route.id)}" aria-pressed="${active ? 'true' : 'false'}">
            <span class="lane-dot lane-dot--${tone}" aria-hidden="true"></span>${esc(route.name)}
          </button>`).join('')}
          ${lanes.length < allLanes.length ? '<button type="button" class="text-button" data-action="show-all-lanes">全部展开</button>' : ''}
        </div>
      </div>` : ''}

      <div class="lane-selectors lane-selectors--cols-${Math.min(lanes.length, 4)}">
        ${lanes.map(({ route, narrator, tone }) => `<div class="lane-selector lane-selector--${tone}">
          <div class="lane-selector-top">
            <span class="lane-dot lane-dot--${tone}" aria-hidden="true"></span>
            <strong>${esc(route.name)}</strong>
            <span class="compact-author-name">· ${esc(narrator.author)}</span>
            ${pickedRoute === route.id ? '<span class="picked-badge">你的直觉</span>' : ''}
          </div>
          ${route.narrators.length > 1 ? `<div class="narrator-pills" role="group" aria-label="选择${esc(route.name)}亲历者">
            ${route.narrators.map(person => `<button type="button" class="narrator-pill narrator-pill--${tone}" data-action="theater-narrator" data-route="${esc(route.id)}" data-person="${esc(person.id)}" aria-pressed="${person.id === narrator.id ? 'true' : 'false'}">${esc(person.author)}</button>`).join('')}
          </div>` : `<span class="single-narrator">亲历者：${esc(narrator.author)}</span>`}
        </div>`).join('')}
      </div>

      <div class="stage-jump-bar">
        <div class="stage-anchors" role="navigation" aria-label="时间阶段快速跳转">
          ${stages.map((s, idx) => `<button type="button" class="stage-anchor${s.outcome ? ' stage-anchor--outcome' : ''}${idx === 0 ? ' is-current' : ''}" data-action="scroll-stage" data-stage-anchor="${idx}" data-value="${idx}">${String(idx + 1).padStart(2, '0')} ${esc(s.label)}</button>`).join('')}
        </div>
        <div class="bar-utilities">
          <span class="kbd-hint" title="键盘按 J 跳下一幕，按 K 跳上一幕">J/K 翻幕</span>
          ${canSwapPair ? '<button type="button" class="text-button" data-action="theater-next-pair">⇄ 换一组亲历者</button>' : ''}
          <div class="mobile-lane-switch" role="group" aria-label="手机阅读视角">
            <button type="button" data-action="mobile-lane" data-value="all" aria-pressed="${mobileLane === 'all' ? 'true' : 'false'}">全线</button>
            ${lanes.map(({ route, tone }, idx) => `<button type="button" data-action="mobile-lane" data-value="${esc(route.id)}" aria-pressed="${mobileLane === route.id ? 'true' : 'false'}">${lanes.length === 2 ? (idx === 0 ? '左线' : '右线') : `线${idx + 1}`}</button>`).join('')}
          </div>
        </div>
      </div>
    </div>

    <div id="theater-timeline-host">${theaterTimelineHtml(question, params, { mobileLane, pickedRoute, kanshan })}</div>

    <div class="mobile-float-bar" id="mobile-float-bar" aria-label="手机快速切线工具栏">
      <div class="mobile-lane-switch" role="group" aria-label="手机悬浮视角切换">
        <button type="button" data-action="mobile-lane" data-value="all" aria-pressed="${mobileLane === 'all' ? 'true' : 'false'}">全线</button>
        ${lanes.map(({ route }, idx) => `<button type="button" data-action="mobile-lane" data-value="${esc(route.id)}" aria-pressed="${mobileLane === route.id ? 'true' : 'false'}">${lanes.length === 2 ? (idx === 0 ? '左线' : '右线') : `线${idx + 1}`}</button>`).join('')}
      </div>
      ${canSwapPair ? '<button type="button" class="float-swap-btn" data-action="theater-next-pair">⇄ 换人</button>' : ''}
    </div>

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
