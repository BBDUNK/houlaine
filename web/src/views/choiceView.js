import { esc, back, kanshanImg } from './common.js';
import { branchMeta } from './divergence.js';
import { planetFor, planetVisual } from '../planets.js';

function assistantMessage(q, assistant) {
  const [rA, rB] = q.routes;
  if (assistant?.mode === 'compare' && rA && rB) {
    const badgesA = rA.narrators.map(n => n.badge || n.author).slice(0, 2).join('；');
    const badgesB = rB.narrators.map(n => n.badge || n.author).slice(0, 2).join('；');
    return {
      pose: 'laptop',
      html: `<strong>不剧透差异速览：</strong>「${esc(rA.name)}」收录了 ${rA.narrators.length} 位亲历者（${esc(badgesA)}），按「${esc(rA.stageLabels.join(' → '))}」展开；「${esc(rB.name)}」收录了 ${rB.narrators.length} 位亲历者（${esc(badgesB)}）。无论先看哪条，进入后都能在顶部一键切换对照。`
    };
  }
  if (assistant?.mode === 'pick') {
    const picked = q.routes[assistant.pickedIndex] ?? q.routes[0];
    const meta = branchMeta(assistant.pickedIndex ?? 0);
    return {
      pose: 'greet',
      html: `如果一时拿不准，建议先点上方高亮的 <strong>${meta.symbol} · ${esc(picked.actionLabel)}</strong> 开始读——看到一半随时可以在顶部标签一键切去另一条平行世界线。`
    };
  }
  if (assistant?.mode === 'trust') {
    const total = q.routes.reduce((s, r) => s + r.narrators.length, 0);
    return {
      pose: 'laptop',
      html: `本题共收录 ${total} 位知乎真实亲历者，每一幕都附带可展开的<strong>中文原句依据</strong>与<strong>知乎原回答外链</strong>，绝不替你编造结局。<a class="kanshan-inline-link" href="#/audit">查看 AI 溯源工坊 ↗</a>`
    };
  }
  return {
    pose: 'idle',
    html: `站在这个岔路口拿不准先看哪一条吗？点下方按钮，我可以在<strong>不剧透</strong>的前提下帮你快速对比两条线，或者替你挑一条起跑。`
  };
}

export function choiceView(q, assistant = null) {
  const reply = assistantMessage(q, assistant);
  const pickedId = assistant?.mode === 'pick' ? q.routes[assistant.pickedIndex]?.id : null;

  return `<div class="choice-shell">
    <div class="crumb">${back}</div>
    <section class="choice-layout">
      <div class="choice-head">
        <span class="feed-kicker">${esc(q.tag)}</span>
      </div>
      <h1>${esc(q.title)}</h1>
      <p class="premise">${esc(q.premise)}</p>

      <h2 class="prompt">你想先走哪一条世界线？</h2>
      <div class="choices">${q.routes.map((route, i) => {
        const meta = branchMeta(i);
        const scenes = route.narrators.reduce((sum, n) => sum + n.scenes.length, 0);
        const recommended = pickedId === route.id ? ' is-recommended' : '';
        return `<button type="button" class="choice choice--${meta.tone}${recommended}" data-action="choose" data-route="${esc(route.id)}">
          <span class="choice-top">
            <span>${meta.symbol}${recommended ? ' · 看山推荐先看' : ''}</span>
            <small>${route.narrators.length} 位亲历者 · ${scenes} 幕</small>
          </span>
          <span class="choice-label planet-choice-label">${planetVisual(planetFor(q, route), { size: 'card' })}${esc(route.actionLabel)}</span>
          <span class="choice-narrators">亲历者：${route.narrators.map(n => esc(n.author)).join('、')}</span>
          <span class="choice-enter">前往这条路线 →</span>
        </button>`;
      }).join('')}</div>

      <aside class="kanshan-dock" aria-label="刘看山 AI 选线助手">
        <div class="kanshan-avatar kanshan-avatar--lg">${kanshanImg(reply.pose, '刘看山 AI 选线助手')}</div>
        <div class="kanshan-body">
          <div class="kanshan-header">
            <span class="kanshan-name">刘看山</span>
            <span class="kanshan-role">AI 选线助手</span>
          </div>
          <p class="kanshan-reply" aria-live="polite">${reply.html}</p>
          <div class="kanshan-prompts" role="group" aria-label="向刘看山提问">
            <button type="button" class="kanshan-chip" data-action="kanshan-ask" data-value="compare" aria-pressed="${assistant?.mode === 'compare' ? 'true' : 'false'}">两条线看点对比</button>
            <button type="button" class="kanshan-chip" data-action="kanshan-ask" data-value="pick" aria-pressed="${assistant?.mode === 'pick' ? 'true' : 'false'}">拿不准，帮我挑一条</button>
            <button type="button" class="kanshan-chip" data-action="kanshan-ask" data-value="trust" aria-pressed="${assistant?.mode === 'trust' ? 'true' : 'false'}">这些故事真实吗？</button>
          </div>
        </div>
      </aside>
    </section>
  </div>`;
}
