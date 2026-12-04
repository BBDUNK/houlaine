import './styles/tokens.css';
import './styles/app.css';
import { parseHash, plazaLink, questionLink, theaterLink } from './router.js';
import { forReading } from './store.js';
import { nextNarratorPair } from './comparison.js';
import { copyInvitation, shareQuestion } from './share.js';
import { generateWorldline, generationAvailable } from './api.js';
import { loadAnswerCollections, loadAuditSample, loadWorldlines } from './state/dataLoader.js';
import { plazaDiscoveryContent, plazaView } from './views/plazaView.js';
import { theaterTimelineHtml, theaterView } from './views/theaterView.js';
import { answersView } from './views/answersView.js';
import { customView, fillExample } from './views/customView.js';
import { auditView } from './views/auditView.js';
import { notFoundView } from './views/notFoundView.js';

const main = document.querySelector('main');
const notice = document.querySelector('#notice');
const manual = document.querySelector('#manual');
const copyField = manual.querySelector('textarea');
const copyHelp = document.querySelector('#copy-help');

// Single structured application state (replaces 22 scattered globals)
const app = {
  worldlines: [],
  collections: [],
  collectionsReady: false,
  audit: null,
  route: { page: 'plaza' },
  plaza: { stage: 'all', query: '' },
  theater: {
    question: null,
    params: new URLSearchParams(),
    blindPick: false,
    pickedRoute: null,
    mobileLane: 'both'
  },
  custom: {
    input: '',
    available: null,
    error: '',
    request: null,
    progressMessage: '',
    stepIndex: 0,
    result: null,
    question: null,
    params: new URLSearchParams(),
    mobileLane: 'both'
  },
  noticeTimer: null
};

function stepIndexFor(msg = '') {
  if (/核对|核验|校验|完成/.test(msg)) return 3;
  if (/直答|编织|提取|整理/.test(msg)) return 2;
  if (/检索|搜索|知乎|读取/.test(msg)) return 1;
  return 0;
}

function updateNav(page) {
  const active = page === 'audit' ? 'nav-audit' : page === 'custom' ? 'nav-custom' : 'nav-plaza';
  for (const link of document.querySelectorAll('nav a')) {
    if (link.id === active && page !== 'missing') link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

function showNotice(text) {
  clearTimeout(app.noticeTimer);
  notice.textContent = text;
  app.noticeTimer = setTimeout(() => { notice.textContent = ''; }, 3200);
}

function render(moveFocus = true) {
  const { page } = app.route;
  let title = '世界线广场';

  if (page === 'plaza') {
    main.innerHTML = plazaView(app.worldlines, app.collections, app.plaza, app.collectionsReady);
  } else if (page === 'theater' && app.theater.question) {
    const q = app.theater.question;
    const idx = app.worldlines.indexOf(q);
    const next = idx >= 0 ? app.worldlines[(idx + 1) % app.worldlines.length] : null;
    main.innerHTML = theaterView(q, app.theater.params, {
      nextQuestion: next,
      blindPick: app.theater.blindPick,
      pickedRoute: app.theater.pickedRoute,
      mobileLane: app.theater.mobileLane
    });
    title = q.title;
  } else if (page === 'answers' && app.route.collection) {
    main.innerHTML = answersView(app.route.collection);
    title = app.route.collection.title;
  } else if (page === 'custom') {
    title = '专属提问';
    if (app.custom.result && app.custom.question) {
      const modeLabel = (app.custom.result.mode === 'zhida' ? '知乎直答 · 原句已核验' : '知乎检索候选') +
        (app.custom.result.incomplete ? ' · 单线候选' : '');
      main.innerHTML = theaterView(app.custom.question, app.custom.params, {
        mobileLane: app.custom.mobileLane,
        customMeta: { modeLabel }
      });
    } else {
      main.innerHTML = customView(app.worldlines[0], app.custom);
    }
  } else if (page === 'audit' && app.audit) {
    main.innerHTML = auditView(app.audit);
    title = 'AI 溯源工坊';
  } else {
    main.innerHTML = notFoundView();
    title = '未找到页面';
  }

  document.title = title + ' · 回到未来';
  updateNav(page);
  if (moveFocus) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

// Partial in-place update for Theater timeline (zero full-page flash or scroll jump!)
function refreshTheaterInPlace() {
  const isCustom = app.route.page === 'custom' && app.custom.question;
  const ctx = isCustom ? app.custom : app.theater;
  if (!ctx.question) return;
  const host = document.querySelector('#theater-timeline-host');
  if (!host) { render(false); return; }
  host.innerHTML = theaterTimelineHtml(ctx.question, ctx.params, {
    mobileLane: ctx.mobileLane,
    pickedRoute: isCustom ? null : app.theater.pickedRoute
  });
  // Sync pill pressed states in sticky bar
  for (const btn of document.querySelectorAll('[data-action="theater-narrator"]')) {
    const activeId = ctx.params.get(btn.dataset.route);
    if (activeId) btn.setAttribute('aria-pressed', String(btn.dataset.person === activeId));
  }
  for (const btn of document.querySelectorAll('[data-action="mobile-lane"]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.value === ctx.mobileLane));
  }
}

function refreshPlazaDiscovery() {
  const host = document.querySelector('#plaza-discovery');
  if (host) {
    host.innerHTML = plazaDiscoveryContent(app.worldlines, app.collections, app.plaza, app.collectionsReady);
  }
  for (const btn of document.querySelectorAll('[data-action="plaza-stage"]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.value === app.plaza.stage));
  }
}

async function ensureCollections() {
  if (app.collectionsReady) return;
  try {
    app.collections = await loadAnswerCollections();
    app.collectionsReady = true;
    if (app.route.page === 'plaza') refreshPlazaDiscovery();
  } catch { /* Non-fatal: curated theaters remain fully usable. */ }
}

async function checkGenerationAvailability() {
  app.custom.available = null;
  if (app.route.page === 'custom' && !app.custom.result) render(false);
  app.custom.available = await generationAvailable();
  if (app.route.page === 'custom' && !app.custom.result) render(false);
}

async function navigate(moveFocus = true) {
  const parsed = parseHash(location.hash);
  if (parsed.page !== 'custom' && app.custom.request) {
    app.custom.request.abort();
    app.custom.request = null;
  }
  if (manual.open) manual.close();
  notice.textContent = '';

  if (parsed.page === 'plaza') {
    app.route = parsed;
    app.plaza.stage = parsed.filters?.get('stage') || 'all';
    app.plaza.query = (parsed.filters?.get('q') || '').slice(0, 80);
    render(moveFocus);
    ensureCollections();
    return;
  }

  if (parsed.page === 'theater') {
    const q = app.worldlines.find(item => item.id === parsed.id);
    if (!q) {
      app.route = { page: 'missing' };
      render(moveFocus);
      return;
    }
    if (parsed.legacy) history.replaceState(null, '', theaterLink(q, parsed.params));
    app.route = parsed;
    app.theater.question = q;
    app.theater.params = new URLSearchParams(parsed.params);
    if (parsed.branch && parsed.params.get('person')) {
      app.theater.params.set(parsed.branch, parsed.params.get('person'));
    }
    app.theater.blindPick = parsed.params.get('pick') === '1';
    app.theater.pickedRoute = null;
    app.theater.mobileLane = 'both';
    render(moveFocus);
    return;
  }

  if (parsed.page === 'answers') {
    main.innerHTML = '<p class="loading-status" role="status">正在加载知乎原答对照…</p>';
    await ensureCollections();
    const col = app.collections.find(item => item.id === parsed.id);
    app.route = col ? { ...parsed, collection: col } : { page: 'missing' };
    render(moveFocus);
    return;
  }

  if (parsed.page === 'audit') {
    app.route = parsed;
    if (!app.audit) {
      main.innerHTML = '<p class="loading-status" role="status">正在加载 AI 溯源样例…</p>';
      try { app.audit = await loadAuditSample(); } catch { app.route = { page: 'missing' }; }
    }
    render(moveFocus);
    return;
  }

  if (parsed.page === 'custom') {
    app.route = parsed;
    if (parsed.q && !app.custom.result) app.custom.input = parsed.q;
    render(moveFocus);
    if (!app.custom.result && app.custom.available === null) checkGenerationAvailability();
    return;
  }

  app.route = { page: 'missing' };
  render(moveFocus);
}

async function runCustomGeneration(questionText) {
  if (app.custom.request) return;
  const trimmed = questionText.trim();
  if (!trimmed) return;
  app.custom.input = trimmed;
  app.custom.error = '';
  app.custom.progressMessage = '正在拆解两条平行选择…';
  app.custom.stepIndex = 0;
  const controller = new AbortController();
  app.custom.request = controller;
  const timeout = setTimeout(() => controller.abort(), 40000);
  render(false);

  try {
    const result = await generateWorldline(trimmed, msg => {
      if (app.custom.request !== controller) return;
      app.custom.progressMessage = msg;
      app.custom.stepIndex = stepIndexFor(msg);
      const statusEl = document.querySelector('#generation-status');
      if (statusEl) { statusEl.textContent = msg; statusEl.hidden = false; }
      const steps = document.querySelectorAll('#weaver-steps .weaver-step');
      steps.forEach((el, idx) => {
        el.classList.toggle('is-done', idx < app.custom.stepIndex);
        el.classList.toggle('is-active', idx === app.custom.stepIndex);
      });
    }, controller.signal);
    if (app.custom.request !== controller) return;
    app.custom.result = result;
    app.custom.question = forReading(result.worldline);
    app.custom.params = new URLSearchParams();
    app.custom.mobileLane = 'both';
    app.custom.request = null;
    render(true);
  } catch (err) {
    if (app.custom.request !== controller) return;
    app.custom.error = err.name === 'AbortError' ? '观测暂时超时，请稍后重试。' : err.message;
    app.custom.request = null;
    render(false);
  } finally {
    clearTimeout(timeout);
  }
}

async function onAction(event) {
  const exampleBtn = event.target.closest('button[data-example]');
  if (exampleBtn) {
    fillExample(exampleBtn.form, Number(exampleBtn.dataset.example));
    app.custom.input = exampleBtn.form.elements.question.value;
    return;
  }
  const btn = event.target.closest('button[data-action]');
  if (!btn || btn.disabled) return;
  const action = btn.dataset.action;

  if (action === 'home-example') {
    const input = document.querySelector('#home-ask-input');
    if (input) { input.value = btn.dataset.value || ''; input.focus(); }
    return;
  }
  if (action === 'plaza-stage') {
    app.plaza.stage = btn.dataset.value || 'all';
    history.replaceState(null, '', plazaLink({ stage: app.plaza.stage, q: app.plaza.query }));
    refreshPlazaDiscovery();
    return;
  }
  if (action === 'clear-plaza') {
    app.plaza = { stage: 'all', query: '' };
    const search = document.querySelector('#plaza-search');
    if (search) search.value = '';
    history.replaceState(null, '', '#/');
    refreshPlazaDiscovery();
    return;
  }
  if (action === 'blind-pick' || action === 'blind-skip') {
    app.theater.blindPick = false;
    app.theater.pickedRoute = action === 'blind-pick' ? btn.dataset.route : null;
    app.theater.params.delete('pick');
    history.replaceState(null, '', theaterLink(app.theater.question, app.theater.params));
    render(false);
    return;
  }
  if (action === 'theater-narrator') {
    const isCustom = app.route.page === 'custom' && app.custom.question;
    const ctx = isCustom ? app.custom : app.theater;
    ctx.params.set(btn.dataset.route, btn.dataset.person);
    if (!isCustom) history.replaceState(null, '', theaterLink(ctx.question, ctx.params));
    refreshTheaterInPlace();
    return;
  }
  if (action === 'theater-next-pair') {
    const isCustom = app.route.page === 'custom' && app.custom.question;
    const ctx = isCustom ? app.custom : app.theater;
    const next = nextNarratorPair(ctx.question, ctx.params);
    if (!next) return;
    ctx.params = next;
    if (!isCustom) history.replaceState(null, '', theaterLink(ctx.question, ctx.params));
    refreshTheaterInPlace();
    document.querySelector('.theater-sticky-bar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (action === 'scroll-stage') {
    const el = document.querySelector('#stage-row-' + btn.dataset.value);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (action === 'mobile-lane') {
    const isCustom = app.route.page === 'custom' && app.custom.question;
    const ctx = isCustom ? app.custom : app.theater;
    ctx.mobileLane = btn.dataset.value || 'both';
    refreshTheaterInPlace();
    return;
  }
  if (action === 'share') {
    const q = app.route.page === 'custom' ? app.custom.question : app.theater.question;
    if (!q) return;
    const result = await shareQuestion(q, location, navigator);
    if (result.status === 'copied') showNotice('已复制盲选邀请与问题链接');
    else if (result.status === 'manual') {
      copyField.value = result.invitation;
      copyHelp.hidden = true;
      manual.showModal();
      copyField.focus();
      copyField.select();
    }
    return;
  }
  if (action === 'custom-cancel') {
    app.custom.request?.abort();
    app.custom.request = null;
    app.custom.error = '已取消生成，你可以修改问题后重试。';
    render(false);
    return;
  }
  if (action === 'custom-recheck') {
    app.custom.error = '';
    checkGenerationAvailability();
    return;
  }
  if (action === 'new-question') {
    app.custom.result = app.custom.question = null;
    app.custom.params = new URLSearchParams();
    render(true);
  }
}

function onSubmit(event) {
  if (event.target.id === 'home-ask-form') {
    event.preventDefault();
    const val = event.target.elements.question.value.trim();
    app.custom.input = val;
    app.custom.result = app.custom.question = null;
    location.hash = '#/custom' + (val ? '?q=' + encodeURIComponent(val) : '');
    return;
  }
  if (event.target.id === 'custom-form') {
    event.preventDefault();
    const field = event.target.elements.question;
    const val = field.value.trim();
    if (!val) { field.reportValidity(); return; }
    if (app.custom.available !== true) return;
    runCustomGeneration(val);
  }
}

function onInput(event) {
  if (event.target.id === 'plaza-search') {
    app.plaza.query = event.target.value.slice(0, 80);
    history.replaceState(null, '', plazaLink({ stage: app.plaza.stage, q: app.plaza.query }));
    refreshPlazaDiscovery();
  } else if (event.target.id === 'custom-question') {
    app.custom.input = event.target.value;
  }
}

async function start() {
  try {
    app.worldlines = await loadWorldlines();
    await navigate(false);
    window.addEventListener('hashchange', () => navigate(true));
    main.addEventListener('click', onAction);
    main.addEventListener('submit', onSubmit);
    main.addEventListener('input', onInput);
  } catch {
    main.innerHTML = '<div class="focus-page"><section class="composer-card"><h1>世界线档案加载失败</h1><p class="hero-sub">请检查网络后重新加载。</p><button type="button" class="primary" data-action="reload">重新加载</button></section></div>';
    main.querySelector('[data-action="reload"]')?.addEventListener('click', () => location.reload());
  }
}

manual.addEventListener('click', event => {
  if (event.target !== manual) return;
  const box = manual.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) manual.close();
});

document.querySelector('#retry-copy').addEventListener('click', async () => {
  if (await copyInvitation(copyField.value, navigator)) {
    if (manual.open) manual.close();
    showNotice('已复制盲选邀请与问题链接');
  } else if (manual.open) {
    copyHelp.textContent = '当前浏览器未开放剪贴板，请长按上方文字手动复制。';
    copyHelp.hidden = false;
    copyField.focus();
    copyField.select();
  }
});

document.querySelector('#skip').onclick = event => { event.preventDefault(); main.focus(); };
start();
