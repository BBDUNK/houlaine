import './explorer.css';
import { generateWorldline, generationAvailable } from './api.js';
import {
  buildMaps,
  concernGroups,
  entries,
  firstMap,
  legacyLink,
  makeMap,
  mapLink,
  selectNode,
} from './network.js';
import { mapView, mountGraph } from './mapView.js';
import { askView, evidenceView, findView, notesView } from './libraryViews.js';
import { esc, findLink, icon } from './ui.js';

document.querySelector('.top-search button').innerHTML = icon('search', 16);
const main = document.querySelector('main');
const notice = document.getElementById('notice');
const base = import.meta.env.BASE_URL;
function readSaved(kind, key) {
  try {
    const v = JSON.parse(window[kind].getItem(key));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function writeSaved(kind, key, value) {
  try {
    window[kind].setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
const notesKey = 'zhijing-notes-v1',
  liveKey = 'zhijing-session-v1';
let notes = readSaved('localStorage', notesKey).filter(
  (n) => typeof n?.href === 'string' && n.href.startsWith('#/map/'),
);
let generated = readSaved('sessionStorage', liveKey).filter(
  (m) => m?.id?.startsWith('local-') && m.branches?.[0]?.people?.[0]?.moments?.length,
);
let library = [],
  maps = [],
  nodes = [],
  selected,
  page,
  dispose = () => {},
  timer;
let available = null,
  checking,
  draft = '',
  status = '',
  pending,
  hot = [],
  loadingHot = false;
let audit,
  auditTask,
  auditFailed = false;
let routeFocus;
const trace = [];
function refreshIndex() {
  maps = [...library, ...generated];
  nodes = entries(maps);
}
function say(message) {
  clearTimeout(timer);
  notice.textContent = message;
  timer = setTimeout(() => {
    notice.textContent = '';
  }, 2800);
}
async function data(name) {
  const response = await fetch(base + 'data/' + name + '.json');
  if (!response.ok) throw new Error(name);
  return response.json();
}
function locationParts() {
  const hash = location.hash.slice(1);
  const i = hash.indexOf('?');
  const path = i < 0 ? hash : hash.slice(0, i);
  let parts;
  try {
    parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    parts = ['missing'];
  }
  return { parts, params: new URLSearchParams(i < 0 ? '' : hash.slice(i + 1)) };
}
function toCanonical(url) {
  history.replaceState(null, '', url);
  draw();
}
function noteIndex() {
  const { map, branch, person, index } = selected;
  return notes.findIndex((n) => n.href === mapLink(map, branch, person, index));
}
function showTrail() {
  if (trace.length < 2) return '';
  return `<nav class="trail" aria-label="本次阅读足迹"><b>阅读足迹</b>${trace
    .slice(-4)
    .map((t, i) => `<a href="${esc(t.href)}">${esc(t.label)}</a>`)
    .join('<i>›</i>')}</nav>`;
}
function draw() {
  dispose();
  dispose = () => {};
  const { parts, params } = locationParts();
  const [kind = 'map', id = firstMap, branch] = parts;
  const previous = page;
  page = kind;
  selected = null;
  if (previous === 'ask' && kind !== 'ask' && pending) {
    pending.abort();
    pending = null;
    status = '';
  }
  if (['w', 'q', 'answers', 'compare', 'orbit'].includes(kind)) {
    const old = maps.find((m) => m.id === id);
    if (old) return toCanonical(legacyLink(kind, old, branch, params));
  }
  if (['plaza', 'setup', 'journey'].includes(kind))
    return toCanonical(findLink(params.get('query') || '', params.get('category') || ''));
  if (kind === 'custom') return toCanonical('#/ask');
  if (kind === 'audit') return toCanonical('#/evidence');
  let title;
  if (kind === 'map') {
    const map = maps.find((m) => m.id === id);
    if (map) {
      selected = selectNode(map, params);
      const { branch, person, index } = selected;
      const href = mapLink(map, branch, person, index);
      if (trace.at(-1)?.href !== href) {
        trace.push({ href, label: person.name + ' · ' + selected.moment.label });
        if (trace.length > 24) trace.shift();
      }
      main.innerHTML =
        mapView(selected, nodes, library, {
          list: params.get('view') === 'list',
          mark: params.get('mark'),
          lens: params.get('lens') || (map.id === firstMap && !params.size ? 'housing' : ''),
          saved: noteIndex() >= 0,
        }) + showTrail();
      dispose = mountGraph(main);
      title = map.title;
    }
  } else if (kind === 'find') {
    main.innerHTML = findView(maps, nodes, params);
    title = '问题索引';
  } else if (kind === 'notes') {
    main.innerHTML = notesView(notes, maps);
    title = '我的摘录';
  } else if (kind === 'ask') {
    if (params.has('q') && previous !== 'ask') draft = params.get('q').slice(0, 160);
    main.innerHTML = askView(draft, available, hot, status, Boolean(pending));
    title = '提问';
    if (available === null && !checking) connect();
  } else if (kind === 'evidence') {
    title = '内容溯源';
    main.innerHTML = audit
      ? evidenceView(audit)
      : auditFailed
        ? '<section class="empty"><h1>溯源样例暂时无法加载</h1><button data-retry-audit>重试</button></section>'
        : '<p role="status">正在加载编辑记录…</p>';
    if (!audit && !auditFailed && !auditTask) loadEvidence();
  }
  if (!title) {
    page = 'missing';
    title = '找不到这个节点';
    main.innerHTML = `<section class="empty sheet"><h1>${title}</h1><p>可以从问题索引重新进入。实时检索的网络仅保存在创建它的浏览器会话中。</p><a class="primary" href="#/find">打开问题索引</a></section>`;
  }
  for (const a of document.querySelectorAll('[data-nav]')) {
    if (a.dataset.nav === page) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.title = title + ' · 知径';
}
async function connect() {
  if (checking) return;
  checking = generationAvailable();
  available = null;
  const result = await checking;
  checking = null;
  available = result;
  if (page === 'ask') {
    const active = document.activeElement?.id === 'dilemma';
    const cursor = active ? document.activeElement.selectionStart : null;
    draw();
    if (active) {
      const field = document.getElementById('dilemma');
      field.focus();
      field.setSelectionRange(cursor, cursor);
    }
  }
}
async function loadEvidence() {
  auditFailed = false;
  auditTask = data('audit-sample');
  try {
    audit = await auditTask;
  } catch {
    auditFailed = true;
  }
  auditTask = null;
  if (page === 'evidence') draw();
}
function toggleNote() {
  const { map, branch, person, moment, index } = selected;
  const i = noteIndex();
  if (i >= 0) notes.splice(i, 1);
  else
    notes.unshift({
      href: mapLink(map, branch, person, index),
      mapId: map.id,
      mapTitle: map.title,
      author: person.name,
      label: moment.label,
      url: moment.url,
      kind: map.mode === 'search' ? '知乎检索摘要' : moment.quote ? '答主原句' : '编辑导读',
      text: moment.quote || moment.text,
      comment: '',
    });
  const persisted = writeSaved('localStorage', notesKey, notes);
  draw();
  main.querySelector('[data-save]')?.focus({ preventScroll: true });
  say(persisted ? (i >= 0 ? '已移除摘录' : '已加入我的摘录') : '此浏览器无法保存，仅在当前页面保留');
}
async function ask() {
  if (pending || available === null) return;
  const input = document.getElementById('dilemma');
  draft = input.value.trim();
  if (!draft) {
    input.value = '';
    input.reportValidity();
    return;
  }
  if (!available) {
    location.hash = findLink(draft);
    return;
  }
  const req = new AbortController();
  pending = req;
  status = '正在准备知乎检索…';
  draw();
  const timeout = setTimeout(() => req.abort(), 40000);
  try {
    const result = await generateWorldline(
      draft,
      (msg) => {
        if (pending === req) {
          status = msg;
          main.querySelector('.progress').textContent = msg;
        }
      },
      req.signal,
    );
    if (pending !== req || page !== 'ask') return;
    const map = makeMap({
      ...result.worldline,
      id:
        'local-' +
        Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(16).padStart(8, '0')).join(
          '',
        ),
      mode: result.mode,
      incomplete: result.incomplete,
    });
    generated = [...generated.slice(-9), map];
    refreshIndex();
    if (!writeSaved('sessionStorage', liveKey, generated))
      say('当前浏览器无法保存此次网络，刷新后需重新检索');
    status = '';
    location.hash = mapLink(map);
  } catch (e) {
    if (pending === req) status = e.name === 'AbortError' ? '检索超时，可以稍后重试。' : e.message;
  } finally {
    clearTimeout(timeout);
    if (pending === req) {
      pending = null;
      if (page === 'ask') draw();
    }
  }
}
async function hotList() {
  if (loadingHot) return;
  loadingHot = true;
  const button = main.querySelector('[data-hot]');
  if (button) {
    button.disabled = true;
    button.textContent = '正在获取热榜…';
  }
  try {
    const r = await fetch(base + 'api/hot-forks', { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error();
    hot = (await r.json()).items;
    status = hot.length ? '' : '当前暂无热榜线索。';
  } catch {
    status = '暂时无法取得热榜，可以直接输入自己的问题。';
  } finally {
    loadingHot = false;
    if (page === 'ask') draw();
  }
}
document.addEventListener('submit', (event) => {
  const form = event.target;
  if (form.matches('[data-search]')) {
    event.preventDefault();
    const q = form.elements.q.value.trim();
    const cat =
      page === 'find' && !form.matches('.top-search') ? locationParts().params.get('category') || '' : '';
    location.hash = findLink(q, cat);
  } else if (form.id === 'ask') {
    event.preventDefault();
    ask();
  }
});
main.addEventListener('input', (event) => {
  const field = event.target;
  if (field.id === 'dilemma') draft = field.value;
  if (field.matches('[data-note]') && notes[field.dataset.note]) {
    notes[field.dataset.note].comment = field.value;
    if (!writeSaved('localStorage', notesKey, notes)) say('当前浏览器无法保存修改');
  }
});
main.addEventListener('click', (event) => {
  const e = event.target.closest('button,a');
  if (!e) return;
  if (e.matches('[data-save]') && selected) toggleNote();
  if (e.matches('[data-layout]') && selected) {
    const { map, branch, person, index } = selected;
    let url = mapLink(map, branch, person, index);
    if (e.dataset.layout === 'list') url += '&view=list';
    if (e.dataset.layout === 'lens') {
      const groups = concernGroups(map);
      const group = groups.find((g) => g.hits.some((h) => h.person === person)) ?? groups[0];
      const hit = group.hits.find((h) => h.person === person) ?? group.hits[0];
      url = mapLink(map, hit.branch, hit.person, hit.index) + '&lens=' + group.id;
    }
    history.replaceState(null, '', url);
    draw();
    main.querySelector('.switch [aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  if (e.matches('[data-read-jump]')) {
    routeFocus = 'reader';
    focusRoute();
  }
  if (e.matches('[data-remove]')) {
    notes.splice(Number(e.dataset.remove), 1);
    const ok = writeSaved('localStorage', notesKey, notes);
    draw();
    say(ok ? '已移除摘录' : '变更仅在当前页面生效');
  }
  if (e.matches('[data-example]')) {
    draft = e.dataset.example;
    const f = document.getElementById('dilemma');
    f.value = draft;
    f.focus();
  }
  if (e.matches('[data-reconnect]')) {
    status = '';
    connect();
    draw();
  }
  if (e.matches('[data-local-search]')) location.hash = findLink(draft.trim());
  if (e.matches('[data-hot]')) hotList();
  if (e.matches('[data-cancel]')) {
    pending?.abort();
    pending = null;
    status = '已取消检索。';
    draw();
  }
  if (e.matches('[data-retry-audit]')) {
    loadEvidence();
    draw();
  }
  if (
    e.matches('.leaf,.fork,.list-answer,.time-nav a') &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey
  ) {
    routeFocus = e.matches('.fork') ? 'fork' : 'reader';
    if (e.hash === location.hash) {
      event.preventDefault();
      focusRoute();
    }
  }
});
function focusRoute() {
  if (routeFocus === 'fork' && page === 'map') {
    main.querySelector('.fork.on')?.focus({ preventScroll: true });
  } else if (routeFocus === 'reader' && page === 'map') {
    const article = document.getElementById('answer');
    article.focus({ preventScroll: true });
    if (matchMedia('(max-width: 900px)').matches) article.scrollIntoView({ block: 'start' });
  } else {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  routeFocus = null;
}
document.addEventListener('keydown', (event) => {
  const picker = document.querySelector('.picker[open]');
  if (picker && event.key === 'Escape') {
    picker.open = false;
    picker.querySelector('summary').focus();
  }
});
document.addEventListener('click', (event) => {
  const picker = document.querySelector('.picker[open]');
  if (picker && !picker.contains(event.target)) picker.open = false;
});
document.querySelector('.skip').onclick = (e) => {
  e.preventDefault();
  main.focus();
};
async function start() {
  try {
    const [s, c] = await Promise.all([data('worldlines'), data('answer-collections')]);
    library = buildMaps(s.worldlines, c.collections);
    refreshIndex();
    draw();
    window.addEventListener('hashchange', () => {
      draw();
      focusRoute();
    });
  } catch {
    main.innerHTML =
      '<section class="empty sheet"><h1>回答网络暂时无法加载</h1><button class="primary">重新加载</button></section>';
    main.querySelector('button').onclick = () => location.reload();
  }
}
start();
