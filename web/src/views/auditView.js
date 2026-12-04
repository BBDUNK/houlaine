import { back, esc, sourceLink } from './common.js';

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
    <div class="crumb">${back}</div>
    <header class="page-head">
      <div><h1>内容如何溯源</h1><p>用一条实际收录的知乎回答，查看原句、提取记录和发布文案。</p></div>
    </header>
    <section class="audit-sheet surface" aria-labelledby="audit-example">
      <div class="audit-identity">
        <p class="eyebrow">${esc(sample.author)} · ${esc(sample.routeLabel)}</p>
        <h2 id="audit-example">${esc(sample.questionTitle)}</h2>
        ${sourceLink(sample.sourceUrl, '打开知乎原回答')}
      </div>
      <div class="audit-pair course-tone-0" data-flight-map="audit">
        <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
        <div class="audit-route course-layer" aria-label="从取证到出版">
          <span><i class="course-node" data-course="evidence" aria-hidden="true"></i>原文取证</span>
          <span><i class="course-node" data-course="evidence" aria-hidden="true"></i>编辑复核</span>
          <span><i class="course-node" data-course="evidence" data-course-active aria-hidden="true"></i>发布分幕</span>
        </div>
        <section class="audit-source">
          <h3>知乎原文片段</h3>
          <p>${esc(sample.sourceNote)}</p>
          <blockquote>${markedExcerpt(sample.rawExcerpt, model.events)}</blockquote>
        </section>
        <section>
          <h3>发布的故事</h3>
          <ol class="audit-list">${sample.publishedScenes.map(scene => `<li><strong>${esc(scene.timeLabel)}</strong>
            ${scene.text.split(/\n\s*\n/).map(paragraph => `<p>${esc(paragraph)}</p>`).join('')}</li>`).join('')}</ol>
        </section>
      </div>
      <details class="audit-details">
        <summary>查看提取与编辑记录</summary>
        <p>${esc(sample.extractionNote)}</p>
        <dl><dt>当时处境</dt><dd>${esc(model.situation)}</dd><dt>实际选择</dt><dd>${esc(model.chosenAction)}</dd></dl>
        <ul class="audit-list">${model.events.map(event => `<li>
          <div class="event-meta"><b class="category category--${categoryStyles[event.category] ?? 'other'}">${esc(event.category)}</b><span>${esc(event.timeBasis || '原文未注明日期')}</span></div>
          <p>${esc(event.summary)}</p><q>${esc(event.quote)}</q>
        </li>`).join('')}</ul>
        <h3>编辑复核</h3><ul>${notes.map(note => `<li>${esc(note)}</li>`).join('')}</ul>
      </details>
    </section>
    <section class="audit-method surface">
      <h2>专属世界线怎样使用知乎</h2>
      <p>系统检索两个选择的知乎材料，通过知乎直答提取有原文支持的节点。系统逐字核对引文。实际返回检索候选时，页面标明来源和材料状态。</p>
      <a class="back" href="#/custom">试着提出自己的问题 →</a>
    </section>
  </div>`;
}
