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
  return `<div class="reading-wrap audit"><div class="crumb">${back}</div>
    <p class="eyebrow"><span class="rule"></span>${esc(sample.routeLabel)} · ${esc(sample.author)}</p>
    <h1>AI 溯源工坊</h1><p class="premise">${esc(sample.questionTitle)}</p>
    <section><h2>原文片段</h2><p class="muted">${esc(sample.sourceNote)}</p>
      <blockquote>${markedExcerpt(sample.rawExcerpt, model.events)}</blockquote>
      ${sourceLink(sample.sourceUrl, '查看出处')}</section>
    <section><h2>模型如何提取</h2><p>${esc(sample.extractionNote)}</p>
      <dl><dt>当时处境</dt><dd>${esc(model.situation)}</dd><dt>实际选择</dt><dd>${esc(model.chosenAction)}</dd></dl>
      <ul class="audit-list">${model.events.map(event => `<li>
        <div class="event-meta"><b class="category category--${categoryStyles[event.category] ?? 'other'}">${esc(event.category)}</b>${esc(event.timeBasis || '原文未注明日期')}</div>
        <p>${esc(event.summary)}</p><q>${esc(event.quote)}</q>
      </li>`).join('')}</ul>
      <p><b>提取判断</b>　${esc(model.status)}</p><p><b>值得追问</b>　${esc(model.followUpQuestion)}</p>
    </section>
    <section><h2>编辑复核</h2><ul>${notes.map(note => `<li>${esc(note)}</li>`).join('')}</ul></section>
    <section><h2>读者看到的分幕</h2><ol class="audit-list">${sample.publishedScenes.map(scene => `<li><b>${esc(scene.timeLabel)}</b><p>${esc(scene.text)}</p></li>`).join('')}</ol></section>
    <section><h2>专属世界线怎样生成</h2>
      <p>知乎搜索分别找到两个选择的中文回答。知乎直答从候选材料挑选亲历原句，服务端逐字核对引文和答主归属。缺少可核验的分幕时，仍可查看标明来源的检索候选。</p>
      <p>编辑取材时还用问题回答接口补充同题材料，用热榜发现潜在主题。</p>
      <a class="back" href="#/custom">试着生成我的世界线</a>
    </section>
  </div>`;
}
