import { esc, back, kanshanImg } from './common.js';
import { branchMeta, choiceForkSvg, divergenceNumber } from './divergence.js';

function assistantMessage(q, assistant) {
  const [rA, rB] = q.routes;
  if (assistant?.mode === 'compare' && rA && rB) {
    const badgesA = rA.narrators.map(n => n.badge || n.author).slice(0, 2).join('；');
    const badgesB = rB.narrators.map(n => n.badge || n.author).slice(0, 2).join('；');
    return {
      pose: 'laptop',
      html: `<strong>不剧透看点对比：</strong>「${esc(rA.name)}」收录了 ${rA.narrators.length} 位亲历者（${esc(badgesA)}），按「${esc(rA.stageLabels.join(' → '))}」展开；「${esc(rB.name)}」收录了 ${rB.narrators.length} 位亲历者（${esc(badgesB)}）。建议先点进你更拿不准的那一边，随时可以一键切去平行对照。`
    };
  }
  if (assistant?.mode === 'pick') {
    const picked = q.routes[assistant.pickedIndex] ?? q.routes[0];
    const meta = branchMeta(assistant.pickedIndex ?? 0);
    return {
      pose: 'greet',
      html: `拿不定主意的话，我建议先从 <strong>${meta.symbol} · ${esc(picked.actionLabel)}</strong> 开始看（已为你高亮标出）——读到任意阶段，都可以直接切去另一条平行世界线对照。`
    };
  }
  if (assistant?.mode === 'trust') {
    const total = q.routes.reduce((s, r) => s + r.narrators.length, 0);
    return {
      pose: 'laptop',
      html: `本题共收录 ${total} 位知乎实名/原答亲历者，每一幕下方都附带可展开核对的<strong>中文原句依据</strong>与<strong>知乎原回答外链</strong>，绝不编造结局。<a class="kanshan-inline-link" href="#/audit">去 AI 溯源工坊查看核验流程 ↗</a>`
    };
  }
  return {
    pose: 'idle',
    html: `站在这个岔路口拿不准先看哪一条吗？我是你的 <strong>AI 选线助手刘看山</strong>——可以帮你先不剧透梳理两条线的视角差异，或直接帮你挑一条起跑。`
  };
}

export function choiceView(q, assistant = null) {
  const baseDiv = divergenceNumber(q);
  const reply = assistantMessage(q, assistant);
  const pickedId = assistant?.mode === 'pick' ? q.routes[assistant.pickedIndex]?.id : null;

  return `<div class="crumb">${back}</div>
    <section class="choice-layout">
      <div class="choice-head">
        <span class="eyebrow">${esc(q.tag)}</span>
        <span class="coord-pill">岔口坐标 ${baseDiv}</span>
      </div>
      <h1>${esc(q.title)}</h1>
      <p class="premise">${esc(q.premise)}</p>
      <div class="fork-stage">${choiceForkSvg(q)}</div>

      <div class="choice-assistant-wrap">
        <aside class="kanshan-card" aria-label="刘看山 AI 选线助手">
          <div class="kanshan-avatar">${kanshanImg(reply.pose, '刘看山 AI 选线助手')}</div>
          <div class="kanshan-body">
            <div class="kanshan-header">
              <span class="kanshan-name">刘看山</span>
              <span class="kanshan-role">AI 选线助手</span>
            </div>
            <p class="kanshan-reply" aria-live="polite">${reply.html}</p>
            <div class="kanshan-prompts" role="group" aria-label="向刘看山提问">
              <button type="button" class="kanshan-chip" data-action="kanshan-ask" data-value="compare" aria-pressed="${assistant?.mode === 'compare' ? 'true' : 'false'}">两条线看点对比</button>
              <button type="button" class="kanshan-chip" data-action="kanshan-ask" data-value="pick" aria-pressed="${assistant?.mode === 'pick' ? 'true' : 'false'}">帮我选一条先看</button>
              <button type="button" class="kanshan-chip" data-action="kanshan-ask" data-value="trust" aria-pressed="${assistant?.mode === 'trust' ? 'true' : 'false'}">这些故事真实吗？</button>
            </div>
          </div>
        </aside>
      </div>

      <h2 class="prompt">你想先看看哪条世界线？</h2>
      <div class="choices">${q.routes.map((route, i) => {
        const meta = branchMeta(i);
        const scenes = route.narrators.reduce((sum, n) => sum + n.scenes.length, 0);
        const recommended = pickedId === route.id ? ' is-recommended' : '';
        return `<button class="choice choice--${meta.tone}${recommended}" data-action="choose" data-route="${esc(route.id)}">
          <span class="choice-top">
            <span>${meta.symbol}${recommended ? ' · 看山推荐先看' : ''}</span>
            <small>${route.narrators.length} 位亲历者 · ${scenes} 幕</small>
          </span>
          <span class="choice-label">${esc(route.actionLabel)}</span>
          <span class="choice-enter">进入此世界线 →</span>
        </button>`;
      }).join('')}</div>
    </section>`;
}
