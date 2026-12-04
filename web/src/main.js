import './styles/tokens.css';
import './styles/app.css';
import './styles/discovery.css';
import './styles/flight.css';
import './styles/planets.css';
import { parseHash, questionLink, readingLink } from './router.js';
import { advance, atChoice, forReading, reading } from './store.js';
import { copyInvitation, shareQuestion } from './share.js';
import { generateWorldline, generationAvailable } from './api.js';
import { plazaResults, plazaView } from './views/plazaView.js';
import { answersView } from './views/discoveryCards.js';
import { companionView, journeyView } from './views/journeyView.js';
import { orbitView } from './views/orbitView.js';
import { makeCatalog } from './discovery.js';
import { flightSteps, loadFlight, pilotId, saveFlight } from './flight.js';
import { choiceView } from './views/choiceView.js';
import { worldlineView } from './views/worldlineView.js';
import { customView, fillExample } from './views/customView.js';
import { esc } from './views/common.js';
import { auditView } from './views/auditView.js';
import { notFoundView } from './views/notFoundView.js';

const main = document.querySelector('main');
const notice = document.querySelector('#notice');
const manual = document.querySelector('#manual');
const copyField = manual.querySelector('textarea');
const copyHelp = document.querySelector('#copy-help');
let questions, catalog, audit, page, question, collection, branch, personId, answerGender, state, noticeTimer, assistant, renderedLocation;
const flight = loadFlight();
let orbitReading = {};
let orbitPaused = false;
const emptyFilters = { query: '', category: '', format: '', gender: '' };
let filters = { ...emptyFilters };
const locationKey = () => location.hash + '\n' + JSON.stringify(history.state?.houlaineReading ?? null);
const custom = { input: '', available: null, error: '', result: null, question: null, request: null };

function updateWeaverStep(message = '') {
  const container = document.querySelector('#weaver-steps');
  if (!container) return;
  const steps = Array.from(container.querySelectorAll('.weaver-step'));
  let active = 0;
  if (/核对|核验|校验|完成/.test(message)) active = 3;
  else if (/直答|编织|提取|整理/.test(message)) active = 2;
  else if (/检索|搜索|知乎|读取/.test(message)) active = 1;
  else active = 0;
  steps.forEach((el, idx) => {
    el.classList.toggle('is-done', idx < active);
    el.classList.toggle('is-active', idx === active);
  });
}

function draw(moveFocus = true) {
  let title = '世界线广场';
  if (page === 'journey') {
    main.innerHTML = journeyView(flight, catalog, resumableReading());
    title = flight.step < flightSteps.length ? `装配刘看山 · 第 ${flight.step + 1} 步` : '我的航线';
  }
  if (page === 'plaza') main.innerHTML = plazaView(catalog, filters, questions);
  if (page === 'answers') {
    main.innerHTML = answersView(collection, branch, personId, answerGender, { ...orbitReading, flight });
    title = collection.title;
  }
  if (page === 'orbit') {
    main.innerHTML = orbitView(collection, { branchId: branch, personId, gender: answerGender, flight, paused: orbitPaused, travel: orbitReading.travel });
    title = collection.title;
  }
  if (page === 'audit') { main.innerHTML = auditView(audit); title = 'AI 溯源工坊'; }
  if (page === 'missing') { main.innerHTML = notFoundView(); title = '未收录的问题'; }
  if (page === 'question') {
    const next = questions[(questions.indexOf(question) + 1) % questions.length];
    const isPilot = question.id === pilotId;
    if (state.routeId) rememberReading(isPilot);
    main.innerHTML = state.routeId ? worldlineView(question, state, next, { ...orbitReading, flight, journal: isPilot })
      : choiceView(question, assistant);
    title = question.title;
  }
  if (page === 'custom') {
    title = '我的专属世界线';
    if (custom.result) {
      const mode = custom.result.mode === 'zhida' ? '知乎直答 · 引文已核验' : '知乎检索候选';
      const partial = custom.result.incomplete ? ' · 另一条线暂缺合适来源' : '';
      main.innerHTML = `<div class="focus-wrap custom-result-bar"><p>${esc(mode + partial)}</p>
        <button class="text-button" data-action="new-question">再问一个问题</button></div>` +
        (state.routeId ? worldlineView(question, state, undefined, { ...orbitReading, flight }) : choiceView(question, assistant));
    } else main.innerHTML = customView(questions[0], custom);
  }
  document.title = title + ' · 回到未来';
  const active = ['question', 'answers', 'orbit'].includes(page) ? 'nav-plaza' : `nav-${page}`;
  for (const item of document.querySelectorAll('.masthead nav a')) {
    if (item.id === active && page !== 'missing') item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  if (moveFocus) { main.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); }
  delete orbitReading.previous;
  delete orbitReading.travel;
  renderedLocation = locationKey();
}

function resumableReading() {
  const saved = flight.lastReading;
  const savedQuestion = questions.find(item => item.id === saved?.questionId);
  if (!savedQuestion) return null;
  const { route, narrator, scene } = reading(savedQuestion, saved);
  return scene ? { href: readingLink(savedQuestion, route, narrator, scene), label: narrator.author + '的星球 · ' + scene.stage } : null;
}

function rememberReading(isPilot) {
  if (flight.lastReading === state) return;
  flight.lastReading = state;
  const { route, narrator } = reading(question, state);
  if (isPilot && state.sceneIndex === narrator.scenes.length - 1 && !flight.completed.includes(route.id)) flight.completed.push(route.id);
  saveFlight(flight);
}

function setReadingHistory(next, push = false) {
  const { route, narrator, scene } = reading(question, next);
  const url = page === 'question' && scene ? readingLink(question, route, narrator, scene) : '';
  history[push ? 'pushState' : 'replaceState']({ houlaineReading: next }, '', url);
}

function navigate(moveFocus, saved) {
  const previousPage = page;
  const previousCollection = collection;
  const previousBranch = branch;
  const previousPerson = personId;
  const route = parseHash(location.hash);
  if (route.legacy) {
    const canonical = questionLink(route.id) + (route.branch ? '/' + encodeURIComponent(route.branch) : '');
    history.replaceState(history.state, '', canonical);
  }
  if (route.page !== 'custom' && custom.request) {
    custom.request.abort();
    custom.request = null;
  }
  question = route.page === 'custom' ? custom.question : questions.find(item => item.id === route.id);
  collection = ['answers', 'orbit'].includes(route.page)
    ? catalog.find(item => item.id === route.id && (route.page === 'orbit' || item.format === 'answers')) : null;
  branch = route.branch;
  personId = route.person;
  answerGender = route.gender;
  page = route.page;
  if ((page === 'question' && (!question || branch && !question.routes.some(item => item.id === branch))) ||
      (['answers', 'orbit'].includes(page) && (!collection || branch && !collection.branches.some(item => item.id === branch)))) page = 'missing';
  state = atChoice(question?.id ?? null);
  orbitReading = {};
  if (page === 'question' && branch) {
    state = advance(question, state, 'choose', branch);
    const entry = reading(question, state).route;
    const personIndex = entry?.narrators.findIndex(person => person.id === route.person) ?? -1;
    if (personIndex >= 0) state = { ...state, narratorIndex: personIndex };
    const sceneIndex = reading(question, state).narrator?.scenes.findIndex(scene => scene.stage === route.stage) ?? -1;
    if (sceneIndex >= 0) state = { ...state, sceneIndex };
  }
  assistant = null;
  if (question && saved?.questionId === question.id && reading(question, saved).scene) state = saved;
  if ((previousPage === 'orbit' || previousPage === 'journey') && (state.routeId || page === 'answers')) {
    orbitReading.travel = 'landing';
  }
  if (manual.open) manual.close();
  notice.textContent = '';
  const sameMap = previousPage === 'orbit' && page === 'orbit' && previousCollection === collection;
  if (sameMap && (previousBranch !== branch || previousPerson !== personId)) orbitReading.travel = 'jump';
  if (previousPage === 'answers' && page === 'answers' && previousCollection === collection && previousPerson !== personId) {
    orbitReading.travel = 'jump';
    orbitReading.previousPerson = previousPerson;
  }
  draw(moveFocus && !sameMap);
  if (sameMap && moveFocus) {
    const selected = personId ? '.galaxy-planet[aria-current]' : '.galaxy-option[aria-current]';
    main.querySelector(selected)?.focus({ preventScroll: true });
  }
  if (page === 'custom' && !custom.result && custom.available === null) {
    generationAvailable().then(ready => {
      custom.available = ready;
      const form = document.querySelector('#custom-form');
      if (page === 'custom' && form && !ready && !custom.request) {
        form.querySelector('[type=submit]').disabled = true;
        document.querySelector('#generation-status').textContent = '当前预览未连接实时服务，可以先阅读精选世界线。';
      }
    });
  }
}

function showCopiedNotice() {
  clearTimeout(noticeTimer);
  notice.textContent = '已复制邀请文案和岔路口链接';
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 3200);
}

async function onAction(event) {
  const example = event.target.closest('button[data-example]');
  if (example) { fillExample(example.form, Number(example.dataset.example)); return; }
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;

  if (action === 'journey-edit') {
    flight.step = 0;
    drawJourneyStep();
    return;
  }
  if (action === 'journey-reset') {
    flight.step = 0;
    flight.selections = {};
    drawJourneyStep();
    return;
  }
  if (action === 'journey-previous') {
    flight.step = Math.max(0, flight.step - 1);
    drawJourneyStep();
    return;
  }
  if (action === 'journey-skip' && flight.step < flightSteps.length) {
    delete flight.selections[flightSteps[flight.step].id];
    flight.step += 1;
    drawJourneyStep();
    return;
  }
  if (action === 'clear-filters') {
    filters = { ...emptyFilters };
    draw(false);
    main.querySelector('#plaza-filters input').focus();
    return;
  }
  if (action === 'orbit-motion') {
    orbitPaused = !orbitPaused;
    button.setAttribute('aria-pressed', String(orbitPaused));
    button.textContent = orbitPaused ? '恢复运转' : '暂停运转';
    main.querySelector('.galaxy-map').dataset.paused = String(orbitPaused);
    return;
  }
  if (action === 'filter-tab') {
    filters.category = button.dataset.value;
    for (const tab of main.querySelectorAll('[data-action="filter-tab"]')) {
      tab.setAttribute('aria-pressed', String(tab === button));
    }
    updateFilters(main.querySelector('#plaza-filters'));
    return;
  }
  if (action === 'quick-custom') {
    custom.input = button.dataset.value || '';
    custom.result = custom.question = null;
    location.hash = '#/custom';
    return;
  }
  if (action === 'new-question') {
    custom.result = custom.question = question = null;
    state = atChoice(null);
    assistant = null;
    history.replaceState(null, '');
    draw();
    return;
  }
  if (!question) return;
  if (action === 'flight-compare') {
    orbitReading.compare = !orbitReading.compare;
    draw(false);
    main.querySelector(orbitReading.compare ? '#flight-comparison-title' : '[data-action="flight-compare"]')?.focus();
    return;
  }
  if (action === 'flight-return' && orbitReading.back?.questionId === question.id) {
    const departed = state;
    state = orbitReading.back;
    orbitReading = { message: '已返回刚才的着陆点', travel: 'jump', previous: departed };
    setReadingHistory(state);
    drawReadingArrival();
    return;
  }
  if (action === 'kanshan-ask') {
    const mode = button.dataset.value;
    if (mode === 'pick') {
      const prev = assistant?.mode === 'pick' ? assistant.pickedIndex : -1;
      const pickedIndex = prev >= 0 ? (prev + 1) % question.routes.length : Math.floor(Math.random() * question.routes.length);
      assistant = { mode: 'pick', pickedIndex };
    } else {
      assistant = { mode };
    }
    draw(false);
    return;
  }
  if (action === 'share') {
    const context = state;
    const result = await shareQuestion(question, location, navigator);
    if (context !== state) return;
    if (result.status === 'copied') {
      showCopiedNotice();
    } else if (result.status === 'manual') {
      copyField.value = result.invitation;
      copyHelp.hidden = true;
      manual.showModal();
      copyField.focus();
      copyField.select();
    }
    return;
  }
  if (action === 'choose-again') {
    if (page === 'question') {
      history.replaceState(null, '', questionLink(question.id));
      navigate(true);
      return;
    }
    state = atChoice(question.id);
    assistant = null;
    history.replaceState(null, '');
    draw(true);
    return;
  }
  const updated = advance(question, state, action, button.dataset.route ?? button.dataset.value);
  if (updated === state) return;
  const leap = state.routeId && (updated.routeId !== state.routeId || updated.narratorIndex !== state.narratorIndex);
  if (leap) {
    const destination = reading(question, updated);
    const aligned = destination.scene.stage === reading(question, state).scene.stage;
    const landing = `已在${destination.narrator.author}的星球着陆 · ${destination.scene.stage}`;
    orbitReading = { back: state, travel: 'jump', previous: state,
      message: aligned || action === 'next-story' ? landing : landing + '，这位答主未讲到之前的阶段' };
  } else {
    orbitReading = { back: orbitReading.back, previous: state };
  }
  if (action === 'choose') {
    assistant = null;
    orbitReading.travel = 'landing';
    setReadingHistory(updated, true);
  } else if (updated.routeId) {
    setReadingHistory(updated);
  }
  state = updated;
  if (leap || action === 'jump') {
    drawReadingArrival();
    return;
  }
  draw(action === 'choose' || action === 'next' || action === 'previous' || action === 'next-story');
}

function drawReadingArrival() {
  draw(false);
  const heading = main.querySelector('.scene-stage h1');
  heading?.focus({ preventScroll: true });
  main.querySelector('.planet-scene')?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

function onKeydown(event) {
  if (!question || !state?.routeId || manual.open) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowRight') {
    const updated = advance(question, state, 'next');
    if (updated !== state) {
      event.preventDefault();
      orbitReading = { back: orbitReading.back, previous: state };
      setReadingHistory(updated);
      state = updated;
      draw(false);
    }
  } else if (event.key === 'ArrowLeft') {
    const updated = advance(question, state, 'previous');
    if (updated !== state) {
      event.preventDefault();
      orbitReading = { back: orbitReading.back, previous: state };
      setReadingHistory(updated);
      state = updated;
      draw(false);
    }
  }
}

function drawJourneyStep() {
  saveFlight(flight);
  draw();
  main.querySelector('#journey-question')?.focus({ preventScroll: true });
}

function updateFilters(form) {
  for (const key of ['query', 'format', 'gender']) filters[key] = form.elements[key].value;
  main.querySelector('#plaza-results').innerHTML = plazaResults(catalog, filters);
}

async function onSubmit(event) {
  if (event.target.id === 'journey-form') {
    event.preventDefault();
    const stage = flightSteps[flight.step];
    const value = event.target.elements.experience.value;
    if (!stage?.options.some(option => option.id === value)) return;
    flight.selections[stage.id] = value;
    flight.step += 1;
    drawJourneyStep();
    return;
  }
  if (event.target.id === 'flight-note-form') {
    event.preventDefault();
    flight.note = event.target.elements.note.value.trim().slice(0, 160);
    saveFlight(flight);
    event.target.querySelector('[role="status"]').textContent = flight.note ? '已保存在这台设备' : '已清空记录';
    return;
  }
  if (event.target.id === 'plaza-filters') {
    event.preventDefault();
    updateFilters(event.target);
    return;
  }
  if (event.target.id !== 'custom-form') return;
  event.preventDefault();
  if (custom.request) return;
  const form = event.target;
  const field = form.elements.question;
  custom.input = field.value.trim();
  field.value = custom.input;
  if (!custom.input) { field.reportValidity(); return; }
  custom.error = '';
  const request = new AbortController();
  custom.request = request;
  const timeout = setTimeout(() => request.abort(), 40000);
  for (const control of form.elements) control.disabled = true;
  const status = document.querySelector('#generation-status');
  status.textContent = '刘看山正在拆解你的选择…';
  updateWeaverStep('拆解');
  try {
    const result = await generateWorldline(custom.input, message => {
      status.textContent = message;
      updateWeaverStep(message);
    }, request.signal);
    if (custom.request !== request) return;
    custom.result = result;
    custom.question = question = forReading(result.worldline);
    state = atChoice(question.id);
    assistant = null;
    draw();
  } catch (error) {
    if (custom.request !== request) return;
    custom.error = error.name === 'AbortError' ? '生成暂时超时，请稍后重试。' : error.message;
    status.textContent = custom.error;
    for (const control of form.elements) control.disabled = false;
  } finally {
    clearTimeout(timeout);
    if (custom.request === request) custom.request = null;
  }
}

async function load(name) {
  const response = await fetch(import.meta.env.BASE_URL + 'data/' + name + '.json');
  if (!response.ok) throw new Error(name);
  return response.json();
}

async function start() {
  try {
    const [stories, auditSample, answerCollections] = await Promise.all([load('worldlines'), load('audit-sample'), load('answer-collections')]);
    questions = stories.worldlines.map(forReading);
    catalog = makeCatalog(questions, answerCollections.collections);
    audit = auditSample;
    navigate(false, history.state?.houlaineReading);
    const syncHistory = () => {
      if (locationKey() !== renderedLocation) navigate(true, history.state?.houlaineReading);
    };
    window.addEventListener('hashchange', syncHistory);
    window.addEventListener('popstate', syncHistory);
    window.addEventListener('keydown', onKeydown);
    main.addEventListener('click', onAction);
    main.addEventListener('submit', onSubmit);
    main.addEventListener('change', event => {
      const form = event.target.form;
      if (form?.id === 'plaza-filters' && event.target.tagName === 'SELECT') updateFilters(form);
      if (form?.id === 'journey-form' && event.target.name === 'experience') {
        flight.selections[flightSteps[flight.step].id] = event.target.value;
        saveFlight(flight);
        main.querySelector('#companion-preview').innerHTML = companionView(flight.selections);
      }
    });
    main.addEventListener('input', event => {
      if (event.target.form?.id === 'plaza-filters' && event.target.name === 'query') updateFilters(event.target.form);
    });
  } catch {
    main.innerHTML = '<div class="focus-wrap"><section class="empty"><h1>世界线加载失败</h1><p>请检查网络连接，再重新打开。</p><button class="primary">重新加载</button></section></div>';
    main.querySelector('button').onclick = () => location.reload();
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
    showCopiedNotice();
  } else if (manual.open) {
    copyHelp.textContent = '当前浏览器未开放剪贴板。请长按上方文字手动复制。';
    copyHelp.hidden = false;
    copyField.focus();
    copyField.select();
  }
});

document.querySelector('#skip').onclick = event => { event.preventDefault(); main.focus(); };
start();
