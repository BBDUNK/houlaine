import { back, esc, kanshanImg, sourceLink } from './common.js';

const categoryStyles = { '亲历': 'experience', '建议': 'advice', '设想': 'hypothesis' };

function markedExcerpt(raw, events) {
  const quotes = events.map(event => event.quote).filter(Boolean);
  let pos = 0;
  let html = '';
  while (pos < raw.length) {
    const match = quotes.map(quote => ({ quote, start: raw.indexOf(quote, pos) }))
      .filter(hit => hit.start >= 0).sort((a, b) => a.start - b.start || b.quote.length - a.quote.length)[0];
    if (!match) return html + esc(raw.slice(pos));
    html += esc(raw.slice(pos, match.start)) + '<mark>' + esc(match.quote) + '</mark>';
    pos = match.start + match.quote.length;
  }
  return html;
}

export function auditView(sample) {
  const model = sample.modelExtraction;
  const notes = Array.isArray(sample.editorNotes) ? sample.editorNotes : [sample.editorNotes];

  return `<div class="audit-page">
    <div class="theater-crumb">${back}</div>
    <header class="audit-hero">
      <div class="hero-top">
        <div class="kanshan-avatar">${kanshanImg('laptop', '刘看山 AI 核查助手')}</div>
        <div class="hero-copy">
          <span class="pill-tag pill-tag--blue">防幻觉核验机制 · ${esc(sample.routeLabel)} · ${esc(sample.author)}</span>
          <h1>AI 溯源工坊</h1>
          <p class="hero-sub">「${esc(sample.questionTitle)}」—— 一屏对照真实知乎原文、知乎直答分类提取与最终上线分幕，确保不编造结局、不把建议当亲历。</p>
        </div>
      </div>
    </header>

    <div class="audit-workbench">
      <section class="audit-panel">
        <div class="audit-panel-head">
          <span class="step-badge">01 原文取证</span>
          ${sourceLink(sample.sourceUrl, '打开知乎原回答')}
        </div>
        <p class="meta-text">${esc(sample.sourceNote)}</p>
        <blockquote class="audit-raw">${markedExcerpt(sample.rawExcerpt, model.events)}</blockquote>

        <div class="audit-divider"></div>
        <div class="audit-panel-head"><span class="step-badge">04 最终上线分幕</span></div>
        <ol class="audit-published">
          ${sample.publishedScenes.map(scene => `<li><strong>${esc(scene.timeLabel)}</strong><p>${esc(scene.text)}</p></li>`).join('')}
        </ol>
      </section>

      <section class="audit-panel">
        <div class="audit-panel-head"><span class="step-badge">02 知乎直答分类提取</span></div>
        <p class="meta-text">${esc(sample.extractionNote)}</p>
        <dl class="audit-kv">
          <div><dt>当时处境</dt><dd>${esc(model.situation)}</dd></div>
          <div><dt>实际选择</dt><dd>${esc(model.chosenAction)}</dd></div>
        </dl>
        <ul class="audit-events">${model.events.map(event => `<li>
          <div class="event-meta">
            <span class="cat-badge cat-badge--${categoryStyles[event.category] ?? 'other'}">${esc(event.category)}</span>
            <span>${esc(event.timeBasis || '原文未注明日期')}</span>
          </div>
          <p>${esc(event.summary)}</p>
          <q>${esc(event.quote)}</q>
        </li>`).join('')}</ul>

        <div class="audit-divider"></div>
        <div class="audit-panel-head"><span class="step-badge">03 编辑人工复核</span></div>
        <ul class="audit-notes">${notes.map(note => `<li>${esc(note)}</li>`).join('')}</ul>
      </section>
    </div>

    <section class="api-matrix" aria-labelledby="api-heading">
      <h2 id="api-heading">已接入的知乎开放平台能力</h2>
      <div class="api-grid">
        <div class="api-card"><code>zhihu_search</code><p>并行检索两条平行选择的真实知乎中文回答、作者与官方 UTM 链接。</p></div>
        <div class="api-card"><code>zhida-fast-1p5</code><p>结构化区分「亲历 / 建议 / 设想」，过滤假设句并提取时间节点。</p></div>
        <div class="api-card"><code>question_answers</code><p>批量拉取同题多篇回答，构建同一条世界线的多位亲历者群像。</p></div>
        <div class="api-card"><code>hot_list</code><p>追踪知乎热榜议题，持续发现值得沉淀的新人生分叉话题。</p></div>
      </div>
    </section>
  </div>`;
}
