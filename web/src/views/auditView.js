import { productName } from '../brand.js';
import { back, esc, sourceLink } from './common.js';

const categoryStyles = { '亲历': 'experience', '建议': 'advice', '设想': 'hypothesis' };
const categoryVerdict = {
  '亲历': '✓ 已通过核验 · 写入上线分幕',
  '建议': '✕ 已拦截 · 自我建议不写成既定事实',
  '设想': '✕ 已拦截 · 未来设想不写成最终结局',
};

function markedExcerpt(raw, events) {
  const indexed = events.map((event, idx) => ({ quote: event.quote, idx, cat: event.category })).filter(x => x.quote);
  let pos = 0;
  let html = '';
  while (pos < raw.length) {
    const match = indexed.map(item => ({ ...item, start: raw.indexOf(item.quote, pos) }))
      .filter(hit => hit.start >= 0).sort((a, b) => a.start - b.start || b.quote.length - a.quote.length)[0];
    if (!match) return html + esc(raw.slice(pos));
    const tone = categoryStyles[match.cat] ?? 'other';
    html += esc(raw.slice(pos, match.start)) + `<mark class="audit-mark audit-mark--${tone}" data-audit-idx="${match.idx}">${esc(match.quote)}</mark>`;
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
      <div><h1>内容如何溯源</h1><p>用一条实际收录的知乎回答，一屏对照原文、知乎直答分类提取与最终上线分幕。点击或悬停下方分类条目可联动高亮原文依据。</p></div>
    </header>
    <section class="audit-sheet surface" id="audit-workbench" aria-labelledby="audit-example">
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
      <details class="audit-details" open>
        <summary>知乎直答分类提取与编辑复核（点击条目联动高亮上方原文）</summary>
        <p>${esc(sample.extractionNote)}</p>
        <dl><dt>当时处境</dt><dd>${esc(model.situation)}</dd><dt>实际选择</dt><dd>${esc(model.chosenAction)}</dd></dl>
        <ul class="audit-list audit-event-list">${model.events.map((event, idx) => {
          const style = categoryStyles[event.category] ?? 'other';
          const verdict = categoryVerdict[event.category] ?? '';
          return `<li class="audit-event-card" data-audit-idx="${idx}" tabindex="0">
            <div class="event-meta"><b class="category category--${style}">${esc(event.category)}</b><span>${esc(event.timeBasis || '原文未注明日期')}</span></div>
            <p>${esc(event.summary)}</p><q>${esc(event.quote)}</q>
            ${verdict ? `<span class="audit-verdict audit-verdict--${style}">${verdict}</span>` : ''}
          </li>`;
        }).join('')}</ul>
        <h3>编辑复核</h3><ul>${notes.map(note => `<li>${esc(note)}</li>`).join('')}</ul>
      </details>
    </section>
    <section class="audit-method surface">
      <h2>「${productName}」怎样使用知乎开放平台</h2>
      <p>系统并行检索多条选择的知乎真实亲历，通过知乎直答（zhida-fast-1p5）区分「亲历 / 建议 / 设想」并逐字核对引文。离线或仅返回检索候选时，页面如实标明来源与材料状态。</p>
      <a class="back" href="#/custom">试着提出自己的问题 →</a>
    </section>
  </div>`;
}
