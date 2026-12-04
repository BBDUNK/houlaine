import { back, esc, sourceLink, kanshanImg } from './common.js';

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
  return `<div class="focus-wrap audit">
    <div class="crumb">${back}</div>
    <section>
      <span class="feed-kicker">${esc(sample.routeLabel)} · ${esc(sample.author)}</span>
      <h1 class="page-title">AI 溯源工坊</h1>
      <p class="premise">${esc(sample.questionTitle)} —— 每一条世界线的每一幕，都严格区分「亲历 / 建议 / 设想」并逐字回溯至知乎中文原回答。</p>
      <aside class="kanshan-dock" aria-label="刘看山核查说明">
        <div class="kanshan-avatar">${kanshanImg('laptop', '刘看山核查助手')}</div>
        <div class="kanshan-body">
          <div class="kanshan-header"><span class="kanshan-name">刘看山</span><span class="kanshan-role">AI 核查助手</span></div>
          <p class="kanshan-reply">下面完整展示一条真实知乎回答如何经过「原文取证 → 知乎直答提取 → 编辑复核 → 上线分幕」四步审核，确保你在世界线里看到的不是 AI 编造的故事，而是真实发生过的生活。</p>
        </div>
      </aside>
    </section>

    <div class="audit-pipeline" aria-label="四步核验流水线">
      <div class="audit-stage"><span>STEP 01</span><b>原文片段定位</b></div>
      <div class="audit-stage"><span>STEP 02</span><b>知乎直答提取</b></div>
      <div class="audit-stage"><span>STEP 03</span><b>编辑人工复核</b></div>
      <div class="audit-stage"><span>STEP 04</span><b>线上世界线分幕</b></div>
    </div>

    <section>
      <h2><span class="step-badge">01</span>原文片段与高亮定位</h2>
      <p class="rail-note">${esc(sample.sourceNote)}</p>
      <blockquote>${markedExcerpt(sample.rawExcerpt, model.events)}</blockquote>
      ${sourceLink(sample.sourceUrl, '查看知乎中文原回答')}
    </section>

    <section>
      <h2><span class="step-badge">02</span>知乎直答结构化提取</h2>
      <p>${esc(sample.extractionNote)}</p>
      <dl><dt>当时处境</dt><dd>${esc(model.situation)}</dd><dt>实际选择</dt><dd>${esc(model.chosenAction)}</dd></dl>
      <ul class="audit-list">${model.events.map(event => `<li>
        <div class="event-meta"><b class="category category--${categoryStyles[event.category] ?? 'other'}">${esc(event.category)}</b><span>${esc(event.timeBasis || '原文未注明日期')}</span></div>
        <p>${esc(event.summary)}</p>
        <q>${esc(event.quote)}</q>
      </li>`).join('')}</ul>
      <p><b>提取判断</b>　${esc(model.status)}</p>
      <p><b>值得追问</b>　${esc(model.followUpQuestion)}</p>
    </section>

    <section>
      <h2><span class="step-badge">03</span>编辑复核记录</h2>
      <ul>${notes.map(note => `<li>${esc(note)}</li>`).join('')}</ul>
    </section>

    <section>
      <h2><span class="step-badge">04</span>读者看到的最终分幕</h2>
      <ol class="audit-list">${sample.publishedScenes.map(scene => `<li><b>${esc(scene.timeLabel)}</b><p>${esc(scene.text)}</p></li>`).join('')}</ol>
    </section>

    <section>
      <h2><span class="step-badge">API</span>已接入的知乎开放能力</h2>
      <p>精选档案与实时专属世界线均基于知乎开放平台真实中文内容构建，服务端逐字校验引文归属，无直答额度时自动降级为带来源的检索候选。</p>
      <div class="capability-grid">
        <div class="capability-card"><code>zhihu_search</code><p>按两条平行选择并行检索真实知乎中文回答、作者与官方 UTM 链接。</p></div>
        <div class="capability-card"><code>zhida-fast-1p5</code><p>从真实摘录中区分「亲历 / 建议 / 设想」并提取时间节点与追问。</p></div>
        <div class="capability-card"><code>question_answers</code><p>编辑取材时拉取同题多篇回答，构建同一世界线的多位过来人群像。</p></div>
        <div class="capability-card"><code>hot_list</code><p>通过知乎热榜发现值得沉淀为平行世界线的新人生分叉议题。</p></div>
      </div>
      <a class="rail-link" href="#/custom">试着生成我的专属世界线 →</a>
    </section>
  </div>`;
}
