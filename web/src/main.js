import './styles/tokens.css';
import './styles/app.css';
import { parseHash, plazaLink, theaterLink } from './router.js';
import { forReading } from './store.js';
import { compareJourneys, nextNarratorPair, resolveActiveRouteIds } from './comparison.js';
import { copyInvitation, shareQuestion } from './share.js';
import { generateWorldline, generationAvailable } from './api.js';
import { loadAnswerCollections, loadAuditSample, loadWorldlines } from './state/dataLoader.js';
import { DEFAULT_KANSHAN, loadKanshan, randomKanshan, saveKanshan } from './domain/kanshan.js';
import { plazaDiscoveryContent, plazaSpotlightHtml, plazaView } from './views/plazaView.js';
import { theaterTimelineHtml, theaterView } from './views/theaterView.js';
import { answersView } from './views/answersView.js';
import { customView, fillExample } from './views/customView.js';
import { auditView } from './views/auditView.js';
import { kanshanView } from './views/kanshanView.js';
import { notFoundView } from './views/notFoundView.js';

const main = document.querySelector('main');
const notice = document.querySelector('#notice');
const manual = document.querySelector('#manual');
const manualTitle = document.querySelector('#manual-title');
const manualDesc = document.querySelector('#manual-desc');
const copyField = manual.querySelector('textarea');
const copyHelp = document.querySelector('#copy-help');
const progressBar = document.querySelector('#read-progress span');

const app = {
  worldlines: [],
  collections: [],
  collectionsReady: false,
  audit: null,
  kanshan: loadKanshan(),
  route: { page: 'plaza' },
  plaza: { stage: 'all', threads: 'all', query: '', spotlightIdx: 0, showAllCollections: false },
  theater: {
    question: null,
    params: new URLSearchParams(),
    blindPick: false,
    pickedRoute: null,
    mobileLane: 'all',
    currentStage: 0
  },
  custom: {
    input: '',
    available: null,
    error: '',
    request: null,
    replaying: false,
    replayTimers: [],
    progressMessage: '',
    stepIndex: 0,
    result: null,
    question: null,
    params: new URLSearchParams(),
    mobileLane: 'all'
  },
  noticeTimer: null,
  stageObserver: null
};

function stepIndexFor(msg = '') {
  if (/核对|核验|校验|完成/.test(msg)) return 3;
  if (/直答|编织|提取|整理/.test(msg)) return 2;
  if (/检索|搜索|知乎|读取/.test(msg)) return 1;
  return 0;
}

function updateNav(page) {
  const map = { audit: 'nav-audit', custom: 'nav-custom', kanshan: 'nav-kanshan' };
  const active = map[page] ?? 'nav-plaza';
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

function clearReplayTimers() {
  for (const id of app.custom.replayTimers) clearTimeout(id);
  app.custom.replayTimers = [];
  app.custom.replaying = false;
}

function teardownTheaterObservers() {
  if (app.stageObserver) {
    app.stageObserver.disconnect();
    app.stageObserver = null;
  }
  if (progressBar) progressBar.style.width = '0%';
}

function setCurrentStageAnchor(index) {
  app.theater.currentStage = index;
  for (const btn of document.querySelectorAll('[data-stage-anchor]')) {
    btn.classList.toggle('is-current', Number(btn.dataset.stageAnchor) === index);
  }
}

function setupTheaterObservers() {
  teardownTheaterObservers();
  const rows = [...document.querySelectorAll('.stage-row[data-stage-index]')];
  if (!rows.length) return;
  if ('IntersectionObserver' in window) {
    app.stageObserver = new IntersectionObserver(entries => {
      const visible = entries
        .filter(e => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setCurrentStageAnchor(Number(visible.target.dataset.stageIndex));
    }, { rootMargin: '-25% 0px -55% 0px', threshold: 0.01 });
    for (const row of rows) app.stageObserver.observe(row);
  }
  onScroll();
}

function onScroll() {
  const isTheater = app.route.page === 'theater' || (app.route.page === 'custom' && app.custom.question);
  if (!isTheater) {
    if (progressBar) progressBar.style.width = '0%';
    return;
  }
  const doc = document.documentElement;
  const max = Math.max(1, doc.scrollHeight - window.innerHeight);
  const pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
  if (progressBar) progressBar.style.width = pct.toFixed(1) + '%';

  const sticky = document.querySelector('#theater-sticky-bar');
  if (sticky) sticky.classList.toggle('is-compact', window.scrollY > 260);

  const floatBar = document.querySelector('#mobile-float-bar');
  if (floatBar) floatBar.classList.toggle('is-visible', window.scrollY > 360);
}

function render(moveFocus = true) {
  teardownTheaterObservers();
  const { page } = app.route;
  let title = '平行广场';

  if (page === 'plaza') {
    main.innerHTML = plazaView(app.worldlines, app.collections, app.plaza, app.collectionsReady, {
      kanshan: app.kanshan,
      generationOnline: app.custom.available,
      spotlightIdx: app.plaza.spotlightIdx,
      showAllCollections: app.plaza.showAllCollections
    });
  } else if (page === 'theater' && app.theater.question) {
    const q = app.theater.question;
    const idx = app.worldlines.indexOf(q);
    const next = idx >= 0 ? app.worldlines[(idx + 1) % app.worldlines.length] : null;
    main.innerHTML = theaterView(q, app.theater.params, {
      nextQuestion: next,
      blindPick: app.theater.blindPick,
      pickedRoute: app.theater.pickedRoute,
      mobileLane: app.theater.mobileLane,
      kanshan: app.kanshan
    });
    title = q.title;
  } else if (page === 'answers' && app.route.collection) {
    main.innerHTML = answersView(app.route.collection);
    title = app.route.collection.title;
  } else if (page === 'kanshan') {
    main.innerHTML = kanshanView(app.kanshan);
    title = '定制刘看山';
  } else if (page === 'custom') {
    title = '专属提问';
    if (app.custom.result && app.custom.question) {
      const modeLabel = app.custom.result.replay
        ? '演示回放 · 真实已核验知乎案例'
        : (app.custom.result.mode === 'zhida' ? '知乎直答 · 原句已核验' : '知乎检索候选') +
          (app.custom.result.incomplete ? ' · 单线候选' : '');
      main.innerHTML = theaterView(app.custom.question, app.custom.params, {
        mobileLane: app.custom.mobileLane,
        customMeta: { modeLabel },
        kanshan: app.kanshan
      });
    } else {
      const flagship = app.worldlines.find(w => w.id === 'grad-four-paths') ?? app.worldlines[0];
      main.innerHTML = customView(flagship, app.custom, app.kanshan);
    }
  } else if (page === 'audit' && app.audit) {
    main.innerHTML = auditView(app.audit, app.kanshan);
    title = 'AI 溯源工坊';
  } else {
    main.innerHTML = notFoundView(app.kanshan);
    title = '未找到页面';
  }

  document.title = title + ' · 后来呢';
  updateNav(page);
  if (page === 'theater' || (page === 'custom' && app.custom.question)) {
    setupTheaterObservers();
  }
  if (moveFocus) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function refreshTheaterInPlace() {
  const isCustom = app.route.page === 'custom' && app.custom.question;
  const ctx = isCustom ? app.custom : app.theater;
  if (!ctx.question) return;
  const host = document.querySelector('#theater-timeline-host');
  if (!host) { render(false); return; }
  host.innerHTML = theaterTimelineHtml(ctx.question, ctx.params, {
    mobileLane: ctx.mobileLane,
    pickedRoute: isCustom ? null : app.theater.pickedRoute,
    kanshan: app.kanshan
  });
  host.classList.remove('is-swapped');
  void host.offsetWidth;
  host.classList.add('is-swapped');

  const { lanes } = compareJourneys(ctx.question, ctx.params);
  for (const btn of document.querySelectorAll('[data-action="theater-narrator"]')) {
    const lane = lanes.find(l => l.route.id === btn.dataset.route);
    if (lane) btn.setAttribute('aria-pressed', String(btn.dataset.person === lane.narrator.id));
  }
  for (const lane of lanes) {
    const selector = document.querySelector(`.lane-selector--${lane.tone} .compact-author-name`);
    if (selector) selector.textContent = '· ' + lane.narrator.author;
  }
  for (const btn of document.querySelectorAll('[data-action="mobile-lane"]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.value === ctx.mobileLane));
  }
  setupTheaterObservers();
}

function refreshPlazaDiscovery() {
  const host = document.querySelector('#plaza-discovery');
  if (host) {
    host.innerHTML = plazaDiscoveryContent(app.worldlines, app.collections, app.plaza, app.collectionsReady, app.plaza.showAllCollections);
  }
  for (const btn of document.querySelectorAll('[data-action="plaza-stage"]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.value === app.plaza.stage));
  }
  for (const btn of document.querySelectorAll('[data-action="plaza-threads"]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.value === app.plaza.threads));
  }
}

async function ensureCollections() {
  if (app.collectionsReady) return;
  try {
    app.collections = await loadAnswerCollections();
    app.collectionsReady = true;
    if (app.route.page === 'plaza') render(false);
  } catch { /* Non-fatal: curated theaters remain usable. */ }
}

async function checkGenerationAvailability() {
  app.custom.available = await generationAvailable();
  if (app.route.page === 'plaza') {
    const input = document.querySelector('#home-ask-input');
    const focused = document.activeElement === input;
    if (!focused) render(false);
  } else if (app.route.page === 'custom' && !app.custom.result) {
    render(false);
  }
}

async function navigate(moveFocus = true) {
  const parsed = parseHash(location.hash);
  if (parsed.page !== 'custom') {
    if (app.custom.request) { app.custom.request.abort(); app.custom.request = null; }
    clearReplayTimers();
  }
  if (manual.open) manual.close();
  notice.textContent = '';

  if (parsed.page === 'plaza') {
    app.route = parsed;
    app.plaza.stage = parsed.filters?.get('stage') || 'all';
    app.plaza.threads = parsed.filters?.get('threads') || 'all';
    app.plaza.query = (parsed.filters?.get('q') || '').slice(0, 80);
    render(moveFocus);
    ensureCollections();
    if (app.custom.available === null) checkGenerationAvailability();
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
    app.theater.mobileLane = 'all';
    app.theater.currentStage = 0;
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

  if (parsed.page === 'kanshan') {
    app.route = parsed;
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

function updateWeaverStepDom(msg, idx) {
  app.custom.progressMessage = msg;
  app.custom.stepIndex = idx;
  const statusEl = document.querySelector('#generation-status');
  if (statusEl) { statusEl.textContent = msg; statusEl.hidden = false; }
  document.querySelectorAll('#weaver-steps .weaver-step').forEach((el, i) => {
    el.classList.toggle('is-done', i < idx);
    el.classList.toggle('is-active', i === idx);
  });
}

function runDemoReplay() {
  if (app.custom.request || app.custom.replaying) return;
  const sampleQ = app.worldlines.find(w => w.id === 'grad-four-paths') ?? app.worldlines[0];
  if (!sampleQ) return;
  app.custom.error = '';
  app.custom.replaying = true;
  app.custom.input = app.custom.input.trim() || sampleQ.title;
  app.custom.progressMessage = '01 正在拆解你的平行选择分叉…';
  app.custom.stepIndex = 0;
  render(false);

  const timeline = [
    [650, '02 正在并行调用知乎搜索（zhihu_search）检索真实亲历…', 1],
    [1350, '03 正在通过知乎直答（zhida-fast-1p5）提炼时间节点并过滤假设句…', 2],
    [2050, '04 正在逐字校验中文原句出处与官方链接…', 3],
    [2650, null, 4]
  ];
  app.custom.replayTimers = timeline.map(([ms, msg, idx]) => setTimeout(() => {
    if (!app.custom.replaying) return;
    if (msg) {
      updateWeaverStepDom(msg, idx);
    } else {
      clearReplayTimers();
      app.custom.result = { mode: 'zhida', replay: true, worldline: sampleQ };
      app.custom.question = sampleQ;
      app.custom.params = new URLSearchParams();
      app.custom.mobileLane = 'all';
      render(true);
      showNotice('演示回放完成：已为你展开 4 线核验对照剧场');
    }
  }, ms));
}

async function runCustomGeneration(questionText) {
  if (app.custom.request || app.custom.replaying) return;
  const trimmed = questionText.trim();
  if (!trimmed) return;
  app.custom.input = trimmed;
  app.custom.error = '';
  app.custom.progressMessage = '正在拆解平行选择分叉…';
  app.custom.stepIndex = 0;
  const controller = new AbortController();
  app.custom.request = controller;
  const timeout = setTimeout(() => controller.abort(), 40000);
  render(false);

  try {
    const result = await generateWorldline(trimmed, msg => {
      if (app.custom.request !== controller) return;
      updateWeaverStepDom(msg, stepIndexFor(msg));
    }, controller.signal);
    if (app.custom.request !== controller) return;
    app.custom.result = result;
    app.custom.question = forReading(result.worldline);
    app.custom.params = new URLSearchParams();
    app.custom.mobileLane = 'all';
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

function setAuditHighlight(idx) {
  for (const el of document.querySelectorAll('#audit-workbench [data-audit-idx]')) {
    el.classList.toggle('is-focused', idx >= 0 && Number(el.dataset.auditIdx) === idx);
  }
}

async function handleShare(blind) {
  const isCustom = app.route.page === 'custom' && app.custom.question;
  const q = isCustom ? app.custom.question : app.theater.question;
  const params = isCustom ? app.custom.params : app.theater.params;
  if (!q) return;
  const result = await shareQuestion(q, location, navigator, { blind, params });
  if (result.status === 'copied') {
    showNotice(blind ? '已复制盲选邀请与问题链接' : '已复制当前亲历者对照链接');
  } else if (result.status === 'manual') {
    manualTitle.textContent = blind ? '发给朋友盲选' : '分享当前平行对照';
    manualDesc.textContent = blind
      ? '复制下方邀请发给朋友。对方点开后会先看到岔路口，选完再展开完整平行对照，不会泄露你的选择。'
      : '复制下方链接，朋友点开即可直达你正在看的这一组亲历者对照。';
    copyField.value = result.invitation;
    copyHelp.hidden = true;
    manual.showModal();
    copyField.focus();
    copyField.select();
  }
}

async function onAction(event) {
  const auditCard = event.target.closest('.audit-event-card');
  if (auditCard) {
    setAuditHighlight(Number(auditCard.dataset.auditIdx));
    return;
  }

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
  if (action === 'spotlight-pick') {
    app.plaza.spotlightIdx = Number(btn.dataset.value) || 0;
    const host = document.querySelector('#plaza-spotlight');
    if (host) host.innerHTML = plazaSpotlightHtml(app.worldlines, app.plaza.spotlightIdx);
    return;
  }
  if (action === 'plaza-stage') {
    app.plaza.stage = btn.dataset.value || 'all';
    history.replaceState(null, '', plazaLink({ stage: app.plaza.stage, threads: app.plaza.threads, q: app.plaza.query }));
    refreshPlazaDiscovery();
    return;
  }
  if (action === 'plaza-threads') {
    app.plaza.threads = btn.dataset.value || 'all';
    history.replaceState(null, '', plazaLink({ stage: app.plaza.stage, threads: app.plaza.threads, q: app.plaza.query }));
    refreshPlazaDiscovery();
    return;
  }
  if (action === 'expand-collections') {
    app.plaza.showAllCollections = true;
    refreshPlazaDiscovery();
    return;
  }
  if (action === 'clear-plaza') {
    app.plaza = { ...app.plaza, stage: 'all', threads: 'all', query: '' };
    const search = document.querySelector('#plaza-search');
    if (search) search.value = '';
    history.replaceState(null, '', '#/');
    refreshPlazaDiscovery();
    return;
  }
  if (action === 'ks-pick') {
    const { slot, value } = btn.dataset;
    app.kanshan = saveKanshan({ ...app.kanshan, [slot]: value, customized: true });
    render(false);
    return;
  }
  if (action === 'ks-random') {
    app.kanshan = saveKanshan(randomKanshan());
    render(false);
    showNotice('已为你随机搭配一套刘看山形象');
    return;
  }
  if (action === 'ks-reset') {
    app.kanshan = saveKanshan({ ...DEFAULT_KANSHAN });
    render(false);
    showNotice('已重置为原生空装刘看山');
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
  if (action === 'stance-pick') {
    const chosen = btn.dataset.route;
    app.theater.pickedRoute = app.theater.pickedRoute === chosen ? null : chosen;
    for (const pill of document.querySelectorAll('[data-action="stance-pick"]')) {
      pill.setAttribute('aria-pressed', String(pill.dataset.route === app.theater.pickedRoute));
    }
    const hint = document.querySelector('.stance-hint');
    if (hint) {
      hint.textContent = app.theater.pickedRoute
        ? '已标记你的直觉，底部刘看山已生成针对性反方提醒'
        : '轻点表态（不挡阅读），解锁刘看山反方提醒';
    }
    refreshTheaterInPlace();
    return;
  }
  if (action === 'toggle-lane') {
    const isCustom = app.route.page === 'custom' && app.custom.question;
    const ctx = isCustom ? app.custom : app.theater;
    const allIds = ctx.question.routes.map(r => r.id);
    const current = resolveActiveRouteIds(ctx.question, ctx.params);
    const targetId = btn.dataset.route;
    let next;
    if (current.includes(targetId)) {
      if (current.length <= 2) {
        showNotice('至少保留两条平行世界线进行对照');
        return;
      }
      next = current.filter(id => id !== targetId);
    } else {
      next = allIds.filter(id => current.includes(id) || id === targetId);
    }
    if (next.length === allIds.length) ctx.params.delete('_lanes');
    else ctx.params.set('_lanes', next.join(','));
    if (ctx.mobileLane !== 'all' && !next.includes(ctx.mobileLane)) ctx.mobileLane = 'all';
    if (!isCustom) history.replaceState(null, '', theaterLink(ctx.question, ctx.params));
    render(false);
    return;
  }
  if (action === 'show-all-lanes') {
    const isCustom = app.route.page === 'custom' && app.custom.question;
    const ctx = isCustom ? app.custom : app.theater;
    ctx.params.delete('_lanes');
    if (!isCustom) history.replaceState(null, '', theaterLink(ctx.question, ctx.params));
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
    showNotice('已为你切换一组新亲历者对照');
    return;
  }
  if (action === 'scroll-stage') {
    const idx = Number(btn.dataset.value);
    const el = document.querySelector('#stage-row-' + idx);
    if (el) {
      setCurrentStageAnchor(idx);
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return;
  }
  if (action === 'mobile-lane') {
    const isCustom = app.route.page === 'custom' && app.custom.question;
    const ctx = isCustom ? app.custom : app.theater;
    ctx.mobileLane = btn.dataset.value || 'all';
    refreshTheaterInPlace();
    return;
  }
  if (action === 'share') { await handleShare(true); return; }
  if (action === 'share-exact') { await handleShare(false); return; }
  if (action === 'custom-replay') { runDemoReplay(); return; }
  if (action === 'custom-cancel') {
    app.custom.request?.abort();
    app.custom.request = null;
    clearReplayTimers();
    app.custom.error = '已取消，你可以修改问题后重试。';
    render(false);
    return;
  }
  if (action === 'custom-recheck') {
    app.custom.error = '';
    app.custom.available = null;
    render(false);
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
    if (app.custom.available === false) {
      // Offline smart mode: never drop user onto a dead disabled button!
      // Extract clean keyword or search directly in curated 46-topic library.
      const keyword = val.replace(/[？?！!。，,、；;“”"'（）()]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length >= 2)
        .sort((a, b) => b.length - a.length)[0] || val;
      app.plaza.stage = 'all';
      app.plaza.threads = 'all';
      app.plaza.query = keyword.slice(0, 24);
      const searchBox = document.querySelector('#plaza-search');
      if (searchBox) searchBox.value = app.plaza.query;
      history.replaceState(null, '', plazaLink({ stage: app.plaza.stage, q: app.plaza.query }));
      refreshPlazaDiscovery();
      document.querySelector('#discovery-shell')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showNotice(app.plaza.query ? `离线体验模式：已为你匹配与「${app.plaza.query}」相关的平行世界线` : '已展开全部七大星区平行议题');
      return;
    }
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
    history.replaceState(null, '', plazaLink({ stage: app.plaza.stage, threads: app.plaza.threads, q: app.plaza.query }));
    refreshPlazaDiscovery();
  } else if (event.target.id === 'custom-question') {
    app.custom.input = event.target.value;
  }
}

function onKeyDown(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  const isTheater = app.route.page === 'theater' || (app.route.page === 'custom' && app.custom.question);
  if (!isTheater) return;
  if (event.key === 'j' || event.key === 'J' || event.key === 'k' || event.key === 'K') {
    const rows = document.querySelectorAll('.stage-row[data-stage-index]');
    if (!rows.length) return;
    const delta = (event.key === 'j' || event.key === 'J') ? 1 : -1;
    const target = Math.max(0, Math.min(rows.length - 1, app.theater.currentStage + delta));
    setCurrentStageAnchor(target);
    rows[target].scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

async function start() {
  try {
    app.worldlines = await loadWorldlines();
    await navigate(false);
    window.addEventListener('hashchange', () => navigate(true));
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    main.addEventListener('click', onAction);
    main.addEventListener('submit', onSubmit);
    main.addEventListener('input', onInput);
    main.addEventListener('mouseover', event => {
      const card = event.target.closest('.audit-event-card');
      if (card) setAuditHighlight(Number(card.dataset.auditIdx));
    });
    main.addEventListener('mouseout', event => {
      if (event.target.closest('.audit-event-card') && !event.relatedTarget?.closest('.audit-event-card')) {
        setAuditHighlight(-1);
      }
    });
  } catch {
    main.innerHTML = '<div class="focus-page"><section class="composer-card"><h1>平行人生档案加载失败</h1><p class="hero-sub">请检查网络后重新加载。</p><button type="button" class="primary" data-action="reload">重新加载</button></section></div>';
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
    showNotice('已复制到剪贴板');
  } else if (manual.open) {
    copyHelp.textContent = '当前浏览器未开放剪贴板，请长按上方文字手动复制。';
    copyHelp.hidden = false;
    copyField.focus();
    copyField.select();
  }
});

document.querySelector('#skip').onclick = event => { event.preventDefault(); main.focus(); };
start();
