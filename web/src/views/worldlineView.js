import { esc, sourceLink, back, kanshanImg } from './common.js';
import { orbitLink, questionLink } from '../router.js';
import { alignedReading, reading } from '../store.js';
import { branchMeta } from './divergence.js';
import { planetFor, planetVisual } from '../planets.js';
import { planetScene } from './planetScene.js';

function flightActions(q, state, otherRoute, orbit) {
  const destination = alignedReading(q, state, otherRoute.id);
  if (!destination) return '';
  const current = reading(q, state);
  const alternate = reading(q, destination.state);
  const stage = destination.exact ? current.scene.stage : alternate.scene.stage;
  const compareCard = ({ route, narrator, scene }) => `<div class="comparison-entry">
    <h3 class="planet-answer-title">${planetVisual(planetFor(q, route, scene, route.narrators.indexOf(narrator)), { size: 'chip' })}${esc(route.name)}星系</h3><p class="answer-author">${esc(narrator.author)} · ${esc(scene.stage)}</p>
    <p>${esc(scene.text)}</p>${sourceLink(scene.evidenceUrl || narrator.sourceUrl, '查看知乎原回答')}</div>`;
  return `<section class="reader-flight" aria-label="星球跃迁">
    ${orbit.message ? `<p class="flight-arrival" role="status"><span class="flight-trajectory" aria-hidden="true"></span>${esc(orbit.message)}</p>` : ''}
    <div class="reader-flight-actions">
      <button type="button" class="secondary voyage-jump" data-action="cross" data-value="${esc(otherRoute.id)}">
        <span aria-hidden="true">↗</span> 跃迁到${esc(otherRoute.name)}星系 · ${esc(stage)}
      </button>
      ${orbit.back ? '<button type="button" class="text-button" data-action="flight-return">跳回刚才</button>' : ''}
      <button type="button" class="text-button" data-action="flight-compare" aria-expanded="${Boolean(orbit.compare)}">${orbit.compare ? '收起对照' : '并排对照'}</button>
    </div>
    ${destination.exact ? '' : `<p class="filter-note">对面的讲述者没有提到「${esc(current.scene.stage)}」，将从「${esc(stage)}」开始。</p>`}
    ${orbit.compare ? `<section class="flight-comparison"><h2 id="flight-comparison-title" tabindex="-1">${destination.exact ? esc(stage) + ' · 两条路' : '对照两条路的着陆点'}</h2>
      <div class="comparison-grid">${compareCard(current)}${compareCard(alternate)}</div>
    </section>` : ''}
  </section>`;
}

export function worldlineView(q, state, nextQuestion, orbit = null) {
  const { route, narrator, scene } = reading(q, state);
  const routeIndex = Math.max(0, q.routes.findIndex(item => item.id === route.id));
  const meta = branchMeta(routeIndex);
  const last = state.sceneIndex + 1 === narrator.scenes.length;
  const hasNextNarrator = state.narratorIndex + 1 < route.narrators.length;
  const nextScene = !last ? narrator.scenes[state.sceneIndex + 1] : null;
  const nextNarrator = hasNextNarrator ? route.narrators[state.narratorIndex + 1] : null;
  const otherRoute = q.routes.find(item => item.id !== route.id);
  const otherIdx = otherRoute ? q.routes.indexOf(otherRoute) : -1;
  const otherMeta = otherIdx >= 0 ? branchMeta(otherIdx) : null;
  const lastFrame = orbit?.previous ? reading(q, orbit.previous) : null;
  const previousPlanet = lastFrame?.scene ? planetFor(q, lastFrame.route, lastFrame.scene, orbit.previous.narratorIndex) : undefined;

  const initial = Array.from(narrator.author || '知')[0] || '知';

  // Top Segmented Worldline Tabs (1-tap parallel switching, preserves stage!)
  const tabsHtml = q.routes.map((r, idx) => {
    const rMeta = branchMeta(idx);
    const active = r.id === route.id;
    return `<button type="button" class="worldline-tab worldline-tab--${rMeta.tone}" role="tab" aria-selected="${active ? 'true' : 'false'}" ${active ? '' : `data-action="cross" data-value="${esc(r.id)}"`}>
      <span>${esc(r.name)}星系</span>
      <span class="tab-count">${r.narrators.length} 颗星球</span>
    </button>`;
  }).join('');

  // Sleek Thread-and-Bead Stage Stepper
  const stepperHtml = route.stageLabels.map(stage => {
    const index = narrator.scenes.findIndex(item => item.stage === stage);
    const isCurrent = index === state.sceneIndex;
    const isAvailable = index >= 0;
    return `<button type="button" class="stage-step${isAvailable ? ' is-available' : ''}" data-action="jump" data-value="${index}" ${isAvailable ? '' : 'disabled title="这位亲历者未提及此阶段"'} ${isCurrent ? 'aria-current="step"' : ''}>
      <span class="stage-dot" aria-hidden="true"></span>
      <span>${esc(stage)}</span>
    </button>`;
  }).join('');

  // Mobile-only narrator pills (desktop shows clean sticky sidebar list!)
  const mobileNarrators = route.narrators.length > 1 ? `<div class="mobile-narrators reader-planet-switch" role="group" aria-label="切换同星系的答主星球">
    <span class="reader-switch-label">同星系的星球</span>
    ${route.narrators.map((person, idx) => `<button type="button" class="route-chip route-chip--${meta.tone}" data-action="select-narrator" data-value="${idx}" aria-pressed="${idx === state.narratorIndex ? 'true' : 'false'}">${planetVisual(planetFor(q, route, undefined, idx), { size: 'chip' })}${esc(person.author)}</button>`).join('')}
  </div>` : '';

  // Smart Primary Next Button (always tells the reader what happens next!)
  let primaryNextBtn = '';
  if (nextScene) {
    const label = nextScene.stage ? `下一幕 · ${nextScene.stage}` : '下一幕';
    primaryNextBtn = `<button type="button" class="primary${meta.tone === 'beta' ? ' primary--beta' : ''}" data-action="next">${esc(label)} →</button>`;
  } else if (nextNarrator) {
    primaryNextBtn = `<button type="button" class="primary${meta.tone === 'beta' ? ' primary--beta' : ''}" data-action="next-story">去${esc(nextNarrator.author)}的星球 →</button>`;
  } else if (otherRoute && otherMeta && !orbit) {
    primaryNextBtn = `<button type="button" class="primary${otherMeta.tone === 'beta' ? ' primary--beta' : ''}" data-action="cross" data-value="${esc(otherRoute.id)}">切去对比 · ${esc(otherRoute.name)} →</button>`;
  }

  // Contextual Liu Kanshan companion message in Right Rail
  let kanshanPose = 'idle';
  let kanshanTip = `你正在看「${esc(route.name)}」中 ${esc(narrator.author)} 的真实经历。点击上方标签可随时切去「${esc(otherRoute?.name ?? '另一条线')}」对齐同阶段对比。`;
  if (last && nextNarrator) {
    kanshanPose = 'sway';
    kanshanTip = narrator.transitionHook
      ? `${esc(narrator.transitionHook)} 点下方即可切换到 ${esc(nextNarrator.author)}。`
      : `读完 ${esc(narrator.author)} 了！这条线上还有 ${esc(nextNarrator.author)} 的不同经历，不妨对比看看。`;
  } else if (last && otherRoute) {
    kanshanPose = 'greet';
    kanshanTip = `「${esc(route.name)}」这一侧已经看完了，去隔壁「${esc(otherRoute.name)}」看看另一条世界线的真实日常吧。`;
  }

  return `<div class="crumb">
    ${nextQuestion ? `<a class="back" href="${esc(orbitLink(q, route.id, '', narrator.id))}">← 返回星系图</a>` : back}
    <span aria-hidden="true">/</span>
    <button type="button" class="back crumb-back" data-action="choose-again" aria-label="回到本题岔路口：${esc(q.title)}">${esc(q.title)}</button>
  </div>

  <div class="zhihu-grid">
    <section class="zhihu-main">
      <article class="reading-card reading-card--${meta.tone}">
        <div class="worldline-tabs" role="tablist" aria-label="切换路线星系">${tabsHtml}</div>
        ${planetScene(q, route, { scene, person: narrator, memberIndex: state.narratorIndex, previous: previousPlanet, travel: orbit?.travel, selections: orbit?.flight.selections })}

        <div class="reading-inner">
          <div class="author-head">
            <div class="author-id">
              <span class="author-avatar" aria-hidden="true">${esc(initial)}</span>
              <div>
                <div class="author-name">${esc(narrator.author)}</div>
                ${narrator.badge ? `<div class="author-badge">${esc(narrator.badge)}</div>` : ''}
              </div>
            </div>
            ${sourceLink(scene.evidenceUrl || narrator.sourceUrl, '查看知乎原回答')}
          </div>

          ${mobileNarrators}

          <div class="stage-stepper" aria-label="时间阶段">${stepperHtml}</div>

          <div class="scene-stage">
            <h1 class="time"${orbit ? ' tabindex="-1"' : ''}>${esc(scene.timeLabel)}</h1>
            <p class="story-text">${esc(scene.text)}</p>
          </div>

          ${scene.evidenceQuote ? `<div class="evidence">
            <details>
              <summary>本幕中文原句依据（知乎原回答可定位）</summary>
              <blockquote>${esc(scene.evidenceQuote)}</blockquote>
              <p>${esc(narrator.sourceNote || narrator.sourceTitle)} 可在知乎出处页搜索这段短句核验。</p>
            </details>
          </div>` : ''}

          <div class="reader-controls">
            <button type="button" class="secondary" data-action="previous" ${state.sceneIndex === 0 ? 'disabled' : ''}>← 上一幕</button>
            <span class="reader-progress">${state.sceneIndex + 1} / ${narrator.scenes.length}<span class="kbd-hint">（键盘 ← → 可翻幕）</span></span>
            ${primaryNextBtn}
          </div>
          ${orbit && otherRoute ? flightActions(q, state, otherRoute, orbit) : ''}
        </div>
      </article>

      ${last ? `<section class="afterword" aria-label="读完延伸">
        ${orbit?.journal && orbit.flight.completed.length === 2 ? `<form id="flight-note-form" class="flight-note-form">
          <label for="flight-note">我现在更想弄清楚的是……</label>
          <textarea name="note" id="flight-note" rows="2" maxlength="160" placeholder="给自己留一句话">${esc(orbit.flight.note)}</textarea>
          <div class="flight-actions"><button type="submit" class="secondary">保存航行记录</button>
            <a class="back" href="#/custom">生成我的世界线</a><span role="status"></span></div>
        </form>` : ''}
        ${narrator.followUp ? `<aside class="follow-up">
          <div class="follow-up-title">知乎评论里的另一重声音</div>
          <q>${esc(narrator.followUp.quote)}</q>
          <p>${esc(narrator.followUp.question)}</p>
        </aside>` : ''}
        ${q.followUp ? `<p class="rail-note"><b>值得再问：</b>${esc(q.followUp)}</p>` : ''}
        ${nextQuestion ? `<div class="next-topic-row">
          <div>
            <small>下一组平行世界线</small>
            <a href="${questionLink(nextQuestion.id)}">${esc(nextQuestion.title)} →</a>
          </div>
          <button type="button" class="secondary secondary--alpha" data-action="share">发给朋友选</button>
        </div>` : ''}
      </section>` : ''}
    </section>

    <aside class="zhihu-rail" aria-label="同路亲历者与伴读助手">
      <div class="rail-card reader-galaxy-rail">
        <div class="rail-title">
          <span>同星系的答主星球</span>
          <span class="rail-sub">${state.narratorIndex + 1} / ${route.narrators.length}</span>
        </div>
        <div class="rail-narrator-list rail-narrator-list--${meta.tone}">
          ${route.narrators.map((person, idx) => {
            return `<button type="button" class="rail-narrator-btn" data-action="select-narrator" data-value="${idx}" aria-pressed="${idx === state.narratorIndex ? 'true' : 'false'}">
              ${planetVisual(planetFor(q, route, undefined, idx), { size: 'chip' })}
              <span class="rail-narrator-info">
                <span class="rail-narrator-name">${esc(person.author)}</span>
                <span class="rail-narrator-badge">${esc(person.badge || `${person.scenes.length} 幕经历`)}</span>
              </span>
            </button>`;
          }).join('')}
        </div>
        <div class="rail-divider"></div>
        <div class="rail-actions">
          ${otherRoute && otherMeta ? `<button type="button" class="secondary secondary--${otherMeta.tone} btn-block" data-action="cross" data-value="${esc(otherRoute.id)}">⇄ 切到${esc(otherRoute.name)}对比</button>` : ''}
          <button type="button" class="secondary btn-block" data-action="share">发给朋友从岔路口选</button>
        </div>
      </div>

      <div class="rail-card">
        <div class="kanshan-rail-head">
          <div class="kanshan-avatar">${kanshanImg(kanshanPose, '刘看山伴读')}</div>
          <div>
            <div><span class="kanshan-name">刘看山</span><span class="kanshan-role">伴读助手</span></div>
            <p class="kanshan-desc">${kanshanTip}</p>
          </div>
        </div>
      </div>
    </aside>
  </div>`;
}
