import { answerCount, categoryName, concernGroups, connections, firstMap, mapLink } from './network.js';
import { avatar, esc, findLink, icon, original } from './ui.js';

function lensHref(map, hit, lens) {
  return mapLink(map, hit.branch, hit.person, hit.index) + '&lens=' + encodeURIComponent(lens);
}
function concernPlot(selected, groups, active) {
  const { map, person, branch } = selected;
  const targets = map.branches
    .flatMap((b) => b.people.map((p) => ({ b, p })))
    .filter(({ p }) => groups.some((g) => g.hits.some((h) => h.person === p)));
  const groupCount = groups.length,
    rows = Math.max(groupCount, targets.length);
  return `<div class="plot"><div class="graph-keys" aria-hidden="true"><span>问题</span><span>共同关切</span><span>提到它的答主</span></div>
    <div class="graph lens-graph" style="--rows:${rows}"><svg class="wires" aria-hidden="true"></svg>
      <div class="root-node"><span>${icon('graph', 27)}</span><b>当前问题</b></div>
      ${groups
        .map((g, i) => {
          const hit = g.hits.find((h) => h.person === person && h.branch === branch) ?? g.hits[0];
          return `<a class="fork tone-${i % 4} ${g === active ? 'on' : ''}" data-fork="${i}" style="grid-row:${1 + Math.round((i * (rows - 1)) / Math.max(1, groupCount - 1))}" href="${esc(lensHref(map, hit, g.id))}" aria-label="${esc(g.name)}，${g.hits.length}份回答"><i></i>${esc(g.name)}</a>`;
        })
        .join('')}
      ${targets
        .map(({ b, p }, i) => {
          const joins = groups.filter((g) => g.hits.some((h) => h.person === p));
          const lens = joins.includes(active) ? active : joins[0];
          const hit = lens.hits.find((h) => h.person === p);
          return `<a class="leaf ${lens === active ? 'matched' : ''}" data-leaf="${joins.map((g) => groups.indexOf(g)).join(' ')}" style="grid-row:${1 + Math.round((i * (rows - 1)) / Math.max(1, targets.length - 1))}" href="${esc(lensHref(map, hit, lens.id))}" ${p === person ? 'aria-current="true"' : ''}>
        ${avatar(p.name, map.branches.indexOf(b))}<span><strong>${esc(p.name)}</strong><small>提到「${esc(hit.term)}」</small></span></a>`;
        })
        .join('')}
    </div></div>`;
}
function diagram(selected, list, lensId) {
  const { map, person, branch } = selected;
  const lenses = concernGroups(map);
  const active = lenses.find((g) => g.id === lensId);
  let row = 1;
  const groups = map.branches
    .map((b, n) => {
      const start = row;
      const branchItem = `<a class="fork tone-${n} ${b === branch ? 'on' : ''}" data-fork="${n}" style="grid-row:${start}/span ${b.people.length}" href="${esc(mapLink(map, b, b.people[0]))}">
      <i></i><span>${esc(b.name)}</span></a>`;
      const answers = b.people
        .map((p, i) => {
          const active = p === person && b === branch;
          return `<a class="leaf tone-${n}" data-leaf="${n}" style="grid-row:${row++}" href="${esc(mapLink(map, b, p, active ? selected.index : 0))}" ${active ? 'aria-current="true"' : ''}>
        ${avatar(p.name, n)}<span><strong>${esc(p.name)}</strong><small>${esc(p.caption)}</small></span>
        ${active ? '<i class="selected-dot"></i>' : ''}
      </a>`;
        })
        .join('');
      return branchItem + answers;
    })
    .join('');
  return `<section class="sheet graph-panel" aria-labelledby="graph-title">
    <header class="panel-head"><h2 id="graph-title">${icon('graph')} 回答关系图</h2>
      <div class="switch" aria-label="展示方式"><button data-layout="graph" aria-pressed="${!list && !active}">按选择</button>${lenses.length ? `<button data-layout="lens" aria-pressed="${Boolean(active) && !list}">按关切</button>` : ''}<button data-layout="list" aria-pressed="${list}">${icon('list', 14)} 列表</button></div></header>
    ${
      list
        ? `<div class="answer-list">${map.branches
            .map(
              (b, i) =>
                `<section><h3>${esc(b.name)}</h3>${b.people
                  .map(
                    (p) =>
                      `<a class="list-answer" href="${esc(mapLink(map, b, p, p === person ? selected.index : 0) + '&view=list')}" ${p === person ? 'aria-current="true"' : ''}>${avatar(p.name, i)}<span><b>${esc(p.name)}</b> · ${esc(p.caption)}</span>${icon('arrow', 14)}</a>`,
                  )
                  .join('')}</section>`,
            )
            .join('')}</div>`
        : active
          ? concernPlot(selected, lenses, active)
          : `<div class="plot"><div class="graph-keys" aria-hidden="true"><span>问题</span><span>选择</span><span>回答</span></div>
       <div class="graph" style="--rows:${row - 1}"><svg class="wires" aria-hidden="true"></svg>
       <div class="root-node"><span>${icon('graph', 27)}</span><b>${map.id === firstMap ? '深圳去留' : '当前问题'}</b></div>${groups}</div></div>`
    }
    <footer class="graph-foot"><span><i></i> ${esc(person.name)}的回答已选中</span><span>${answerCount(map)} 份回答</span></footer>
  </section>`;
}
function reader(selected, saved, lensId, mark) {
  const { map, branch, person, moment, index } = selected;
  const group = lensId ? concernGroups(map).find((g) => g.id === lensId) : null;
  const hit = group?.hits.find((h) => h.person === person && h.index === index);
  const term = hit?.term || mark;
  const emphasize = (value) =>
    term
      ? value
          .split(term)
          .map(esc)
          .join('<mark>' + esc(term) + '</mark>')
      : esc(value);
  const candidate = map.mode === 'search';
  const kind = candidate ? '知乎检索摘要' : moment.quote ? '答主原句' : '编辑导读';
  return `<article class="sheet reader" id="answer" tabindex="-1"><header class="panel-head"><h2>${icon('book')} 回答手记</h2>
    <button class="save" data-save aria-pressed="${saved}">${icon(saved ? 'check' : 'bookmark', 16)} ${saved ? '已摘录' : '摘录'}</button></header>
    <div class="reader-body"><div class="identity">${avatar(person.name, map.branches.indexOf(branch))}<div><strong>${esc(person.name)}</strong><small>${esc(branch.name)}</small></div></div>
    ${hit ? `<p class="reason">沿「${esc(group.name)}」找到 · ${hit.quoted ? '原句' : '导读'}提到「${esc(hit.term)}」</p>` : ''}
    <div class="excerpt"><span>${kind}</span><blockquote>${emphasize(moment.quote || moment.text)}</blockquote></div>
    ${person.moments.length > 1 ? `<nav class="time-nav" aria-label="答主的经历节点">${person.moments.map((m, i) => `<a href="${esc(mapLink(map, branch, person, i) + (group ? '&lens=' + group.id : ''))}" ${i === index ? 'aria-current="step"' : ''}>${esc(m.stage)}</a>`).join('')}</nav>` : ''}
    ${
      moment.quote && moment.text !== moment.quote
        ? `<h3>${esc(moment.label)}</h3>${moment.text
            .split(/\n\s*\n/)
            .map((s) => `<p class="paragraph">${emphasize(s)}</p>`)
            .join('')}`
        : ''
    }
    ${original(moment.url)}
    ${index === person.moments.length - 1 && person.followUp?.quote ? `<details class="comment"><summary>知乎评论里的追问</summary><blockquote>“${esc(person.followUp.quote)}”</blockquote>${person.followUp.question ? `<p>编辑追问 · ${esc(person.followUp.question)}</p>` : ''}</details>` : ''}</div></article>`;
}
export function mapView(selected, nodes, maps, options) {
  const { map } = selected;
  const hits = connections(nodes, selected);
  const picks = [
    'city-choice',
    'grad-four-paths',
    'pivot-vs-stay-deep',
    'thirty-relationship-three',
    'childhood-three-roots',
  ]
    .map((id) => maps.find((m) => m.id === id))
    .filter((m) => m && m.id !== map.id);
  return `<div class="crumb"><a href="#/find">问题索引</a><span> / </span><a href="${esc(findLink('', map.category))}">${esc(categoryName(map))}</a></div>
    <header class="question-head"><div class="intro"><p class="rubric"><i></i> ${map.mode === 'search' ? '知乎检索候选' : map.mode === 'zhida' ? '知乎直答 · 引文已核对' : '问题网络'}</p>
    <h1>${esc(map.title)}</h1><p>${map.id === firstMap ? '有人回到县城重新安顿，有人为了孩子继续留下。沿着他们亲历的选择，看看几年后的生活。' : esc(map.premise)}${map.incomplete ? ' 目前仅一条路线找到可用出处。' : ''}</p></div>
    <div class="header-actions"><button data-read-jump class="quiet">读当前回答 ↓</button><details class="picker"><summary class="quiet change">${icon('swap', 16)} 换个问题</summary><div class="pick-menu">${picks.map((m) => `<a href="${esc(mapLink(m))}"><small>${esc(categoryName(m))}</small>${esc(m.title)}</a>`).join('')}<a href="#/find">浏览全部问题 →</a></div></details></div></header>
    <div class="workspace">${diagram(selected, options.list, options.lens)}${reader(selected, options.saved, options.lens, options.mark)}</div>
    ${
      hits.length
        ? `<section class="related"><div class="section-title"><h2>${icon('link')} 从这段经历继续</h2><a href="#/find">全部问题 ${icon('arrow', 14)}</a></div>
      <div class="connections">${hits
        .map(
          ({ node, reason }, i) => `<a href="${esc(node.href)}" class="connection tone-${i}">
      <small><i></i>${esc(reason)}</small><h3>${esc(node.map.title)}</h3><p>${esc(node.person.name)} · ${esc(node.moment.label)}</p><b aria-hidden="true">↗</b></a>`,
        )
        .join('')}</div></section>`
        : ''
    }
  `;
}

// Paths follow the actual controls, including after a font or viewport change.
export function mountGraph(root) {
  const graph = root.querySelector('.graph');
  if (!graph) return () => {};
  const svg = graph.querySelector('svg.wires');
  function paint() {
    const bounds = graph.getBoundingClientRect();
    const mobile = matchMedia('(max-width: 590px)').matches;
    const origin = graph.querySelector('.root-node');
    function edge(from, to, isRoot) {
      const a = from.getBoundingClientRect(),
        b = to.getBoundingClientRect();
      const vertical = mobile && isRoot;
      const x1 = (vertical ? a.x + a.width / 2 : a.right) - bounds.x,
        y1 = (vertical ? a.bottom : a.y + a.height / 2) - bounds.y;
      const x2 = (vertical ? b.x + b.width / 2 : b.x) - bounds.x,
        y2 = (vertical ? b.y : b.y + b.height / 2) - bounds.y;
      const mid = (x1 + x2) / 2;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute(
        'd',
        vertical ? `M${x1} ${y1} V${y2} H${x2}` : `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`,
      );
      path.setAttribute(
        'class',
        (to.matches('.on,[aria-current]') &&
          (isRoot || !graph.classList.contains('lens-graph') || from.matches('.on'))) ||
          (from.matches('.on') && to.matches('.matched'))
          ? 'lit'
          : 'dim',
      );
      return path;
    }
    const paths = [];
    for (const fork of graph.querySelectorAll('[data-fork]')) {
      paths.push(edge(origin, fork, true));
      for (const leaf of graph.querySelectorAll(`[data-leaf~="${fork.dataset.fork}"]`))
        paths.push(edge(fork, leaf, false));
    }
    paths.sort((a, b) => Number(a.classList.contains('lit')) - Number(b.classList.contains('lit')));
    svg.replaceChildren(...paths);
  }
  const observer = new ResizeObserver(paint);
  observer.observe(graph);
  paint();
  return () => observer.disconnect();
}
