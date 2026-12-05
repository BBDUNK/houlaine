import { categories } from './discovery.js';
import { answerCount, categoryName, searchIndex } from './network.js';
import { avatar, esc, findLink, icon, inputBox, original } from './ui.js';

export function findView(maps, nodes, params) {
  const q = params.get('q')?.trim().slice(0, 160) || '';
  const cat = params.get('category') || '';
  const hits = searchIndex(maps, nodes, q, cat);
  return `<header class="section-intro"><p class="rubric"><i></i> 内容目录</p><h1>问题索引</h1><p>按人生路口浏览，或直接查找一位答主、一句原话。</p></header>
    ${inputBox(q, '搜索问题、答主或原句')}<nav class="chips" aria-label="按主题筛选">${Object.entries({
      '': '全部主题',
      ...categories,
    })
      .map(([k, v]) => `<a href="${esc(findLink(q, k))}" ${cat === k ? 'aria-current="true"' : ''}>${v}</a>`)
      .join('')}</nav>
    <p class="result-count">${hits.length} 个${hits[0]?.related ? '相关' : ''}问题${q ? ' · ' + esc(q) : ''}</p>
    <div class="index-grid">${hits
      .map(
        ({
          map,
          person,
          moment,
          href,
          snippet,
        }) => `<a class="index-card sheet" href="${esc(href)}"><small>${esc(categoryName(map))} <span>·</span> ${answerCount(map)} 份回答</small>
      <h2>${esc(map.title)}</h2><p>${esc(person ? person.name + ' · ' + (snippet || moment.quote || moment.label) : map.premise)}</p><div>${icon('graph', 15)} ${map.branches.length} 种选择 <b>打开节点 →</b></div></a>`,
      )
      .join('')}</div>
    ${hits.length ? '' : `<div class="empty sheet"><h2>暂时没有找到相关回答</h2><p>试试城市、职业或原文中的几个字，也可以写下一个两难问题。</p><a class="primary" href="#/ask?q=${encodeURIComponent(q)}">去提问 ${icon('arrow', 15)}</a></div>`}`;
}
export function notesView(notes, maps) {
  return `<header class="section-intro"><p class="rubric"><i></i> 个人阅读</p><h1>我的摘录</h1><p>把影响你判断的回答放在一起，为每一段留下自己的想法。摘录保存在这台设备。</p></header>
    ${
      notes.length
        ? `<div class="notes-grid">${notes
            .map(
              (note, i) => `<article class="note sheet">
      <small>${esc(note.mapTitle)}</small><div class="identity">${avatar(note.author, i)}<b>${esc(note.author)}</b><span>${esc(note.label)}</span></div>
      <div class="excerpt"><span>${esc(note.kind)}</span><blockquote>${esc(note.text)}</blockquote></div>
      <label>我的想法<textarea rows="2" maxlength="600" data-note="${i}" placeholder="这段经历让我想到……">${esc(note.comment)}</textarea></label>
      <div class="note-links">${maps.some((m) => m.id === note.mapId) ? `<a href="${esc(note.href)}">回到此节点</a>` : ''} ${original(note.url, '原文')}<button data-remove="${i}">移除摘录</button></div></article>`,
            )
            .join('')}</div>`
        : `<div class="empty sheet"><img src="./flight/kanshan-portrait.webp" alt="" width="80" height="80"><h2>还没有摘录</h2><p>在回答手记里点击「摘录」，就能把这一刻连同出处带回来。</p><a class="primary" href="#/">去读一份回答 ${icon('arrow', 15)}</a></div>`
    }`;
}
export function askView(draft, available, hot, progress, running) {
  const action = available ? '从知乎寻找回答' : available === false ? '在收录中查找' : '检查连接中…';
  return `<header class="section-intro"><p class="rubric"><i></i> 从自己的问题出发</p><h1>你站在哪个路口？</h1><p>写下正在犹豫的选择，沿着过来人的回答往下读。</p></header><div class="ask-grid">
  <section class="sheet ask-form"><form id="ask"><label for="dilemma">我的问题</label>
    <textarea id="dilemma" name="question" rows="4" required maxlength="160" placeholder="比如，留在深圳工作，还是回老家生活？" ${running ? 'readonly' : ''}>${esc(draft)}</textarea>
    <p class="help">${available === false ? '当前使用本地题库。输入只在你的浏览器中匹配。' : available ? '提交后将使用知乎搜索与直答整理带出处的回答，请省略个人联系方式。' : '正在检查知乎开放平台连接。'}</p>
    <div class="ask-actions"><button class="primary" ${running || available === null ? 'disabled' : ''}>${action} ${icon('arrow', 16)}</button>${running ? '<button type="button" class="quiet" data-cancel>取消</button>' : ''}
    ${available && !running ? '<button type="button" class="quiet" data-local-search>查找已收录回答</button>' : ''}
    ${available === false ? '<button type="button" class="quiet" data-reconnect>重新检查连接</button>' : ''}</div>
    <p class="progress" role="status">${esc(progress)}</p></form></section>
    <aside class="sheet prompt-ideas"><div class="ideas-head"><h2>换个角度问</h2><img src="./flight/kanshan-portrait.webp" alt="" width="50" height="50"></div>
    ${['留在深圳工作，还是回老家生活？', '毕业先就业，还是再考一年研？', '三十岁要不要转行？'].map((q) => `<button data-example="${esc(q)}" ${running ? 'disabled' : ''}>${esc(q)} ↗</button>`).join('')}
    ${available ? '<button class="hot" data-hot>查看知乎热榜线索</button>' : ''}
    ${hot.length ? `<ul>${hot.map((h) => `<li><button data-example="${esc(h.title.slice(0, 160))}" ${running ? 'disabled' : ''}>${esc(h.title)}</button>${original(h.sourceUrl, '知乎出处')}</li>`).join('')}</ul>` : ''}</aside></div>`;
}
export function evidenceView(s) {
  return `<header class="section-intro"><p class="rubric"><i></i> 来源与编辑</p><h1>一个节点的来处</h1><p>用收录的 Rex 回答，看看从知乎材料到经历节点的过程。</p></header>
    <section class="sheet evidence"><h2>${esc(s.questionTitle)}</h2><p>${esc(s.author)} · ${esc(s.routeLabel)}</p><div class="excerpt"><span>原文节选</span><blockquote>${esc(s.rawExcerpt)}</blockquote></div>${original(s.sourceUrl)}
    <h3>原句怎样使用</h3>${s.modelExtraction.events.map((e) => `<div class="evidence-row"><b>${esc(e.category)}</b><p>“${esc(e.quote)}”</p></div>`).join('')}
    <h3>编辑说明</h3>${s.editorNotes.map((n) => `<p>${esc(n)}</p>`).join('')}</section>`;
}
