import { back, esc, kanshanAvatar, sourceLink } from './common.js';

const categoryStyles = { '亲历': 'experience', '建议': 'advice', '设想': 'hypothesis' };
const categoryVerdict = {
  '亲历': '✓ 已通过核验 · 写入上线分幕',
  '建议': '✕ 已拦截 · 自我建议不写成既定事实',
  '设想': '✕ 已拦截 · 未来设想不写成最终结局'
};

function markedExcerpt(raw, events, activeIdx = -1) {
  const indexed = events.map((event, idx) => ({ quote: event.quote, idx, cat: event.category })).filter(x => x.quote);
  let pos = 0;
  let html = '';
  while (pos < raw.length) {
    const match = indexed
      .map(item => ({ ...item, start: raw.indexOf(item.quote, pos) }))
      .filter(hit => hit.start >= 0)
      .sort((a, b) => a.start - b.start || b.quote.length - a.quote.length)[0];
    if (!match) return html + esc(raw.slice(pos));
    const tone = categoryStyles[match.cat] ?? 'other';
    const focused = match.idx === activeIdx ? ' is-focused' : '';
    html += esc(raw.slice(pos, match.start)) +
      `<mark class="audit-mark audit-mark--${tone}${focused}" data-audit-idx="${match.idx}">${esc(match.quote)}</mark>`;
    pos = match.start + match.quote.length;
  }
  return html;
}

export function auditView(sample, kanshan) {
  const model = sample.modelExtraction;
  const notes = Array.isArray(sample.editorNotes) ? sample.editorNotes : [sample.editorNotes];

  return `<div class="audit-page">
    <div class="theater-crumb">${back}</div>
    <header class="audit-hero">
      <div class="hero-top">
        ${kanshanAvatar(kanshan, { size: 'md', animatedPose: 'laptop', alt: '刘看山 AI 核查助手' })}
        <div class="hero-copy">
          <span class="pill-tag pill-tag--blue">防幻觉核验机制 · ${esc(sample.routeLabel)} · ${esc(sample.author)}</span>
          <h1>AI 溯源工坊</h1>
          <p class="hero-sub">「${esc(sample.questionTitle)}」—— 一屏对照真实知乎原文、知乎直答分类提取与最终上线分幕。<strong>悬停或点击右侧任意一条分类卡</strong>，左侧原文将同步高亮定位原句并展示拦截状态。</p>
        </div>
      </div>
    </header>

    <div class="audit-workbench" id="audit-workbench">
      <section class="audit-panel">
        <div class="audit-panel-head">
          <span class="step-badge">01 原文取证</span>
          ${sourceLink(sample.sourceUrl, '打开知乎原回答')}
        </div>
        <p class="meta-text">${esc(sample.sourceNote)}</p>
        <blockquote class="audit-raw" id="audit-raw">${markedExcerpt(sample.rawExcerpt, model.events)}</blockquote>

        <div class="audit-divider"></div>
        <div class="audit-panel-head"><span class="step-badge">04 最终上线分幕</span></div>
        <ol class="audit-published">
          ${sample.publishedScenes.map(scene => `<li><strong>${esc(scene.timeLabel)}</strong><p>${esc(scene.text)}</p></li>`).join('')}
        </ol>
      </section>

      <section class="audit-panel">
        <div class="audit-panel-head"><span class="step-badge">02 知乎直答分类提取（点击联动左侧原文）</span></div>
        <p class="meta-text">${esc(sample.extractionNote)}</p>
        <dl class="audit-kv">
          <div><dt>当时处境</dt><dd>${esc(model.situation)}</dd></div>
          <div><dt>实际选择</dt><dd>${esc(model.chosenAction)}</dd></div>
        </dl>
        <ul class="audit-events">${model.events.map((event, idx) => {
          const style = categoryStyles[event.category] ?? 'other';
          const verdict = categoryVerdict[event.category] ?? '';
          return `<li class="audit-event-card" data-audit-idx="${idx}" tabindex="0">
            <div class="event-meta">
              <span class="cat-badge cat-badge--${style}">${esc(event.category)}</span>
              <span>${esc(event.timeBasis || '原文未注明日期')}</span>
            </div>
            <p>${esc(event.summary)}</p>
            <q>${esc(event.quote)}</q>
            ${verdict ? `<span class="audit-verdict audit-verdict--${style}">${verdict}</span>` : ''}
          </li>`;
        }).join('')}</ul>

        <div class="audit-divider"></div>
        <div class="audit-panel-head"><span class="step-badge">03 编辑人工复核</span></div>
        <ul class="audit-notes">${notes.map(note => `<li>${esc(note)}</li>`).join('')}</ul>
      </section>
    </div>

    <section class="api-matrix" aria-labelledby="api-heading">
      <h2 id="api-heading">已接入的知乎开放平台能力</h2>
      <div class="api-grid">
        <div class="api-card"><code>zhihu_search</code><p>并行检索两条至多条平行选择的真实知乎中文回答、作者与官方 UTM 链接。</p></div>
        <div class="api-card"><code>zhida-fast-1p5</code><p>结构化区分「亲历 / 建议 / 设想」，过滤假设句并提取时间节点。</p></div>
        <div class="api-card"><code>question_answers</code><p>批量拉取同题多篇回答，构建同一条世界线的多位亲历者群像。</p></div>
        <div class="api-card"><code>hot_list</code><p>追踪知乎热榜议题，持续发现值得沉淀的新人生分叉话题。</p></div>
      </div>
    </section>
  </div>`;
}
