import './styles/tokens.css';
import './styles/app.css';
import { parseHash, questionLink } from './router.js';
import { advance, atChoice, forReading, reading } from './store.js';
import { copyInvitation, shareQuestion } from './share.js';
import { generateWorldline, generationAvailable } from './api.js';
import { plazaView } from './views/plazaView.js';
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
let questions, audit, page, question, state, noticeTimer, assistant;
let plazaTab = 'all';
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
  if (page === 'plaza') main.innerHTML = plazaView(questions, plazaTab);
  if (page === 'audit') { main.innerHTML = auditView(audit); title = 'AI 溯源工坊'; }
  if (page === 'missing') { main.innerHTML = notFoundView(); title = '未收录的问题'; }
  if (page === 'question') {
    const next = questions[(questions.indexOf(question) + 1) % questions.length];
    main.innerHTML = state.routeId ? worldlineView(question, state, next) : choiceView(question, assistant);
    title = question.title;
  }
  if (page === 'custom') {
    title = '我的专属世界线';
    if (custom.result) {
      const mode = custom.result.mode === 'zhida' ? '知乎直答 · 引文已核验' : '知乎检索候选';
      const partial = custom.result.incomplete ? ' · 另一条线暂缺合适来源' : '';
      main.innerHTML = `<div class="focus-wrap custom-result-bar"><p>${esc(mode + partial)}</p>
        <button class="text-button" data-action="new-question">再问一个问题</button></div>` +
        (state.routeId ? worldlineView(question, state) : choiceView(question, assistant));
    } else main.innerHTML = customView(questions[0], custom);
  }
  document.title = title + ' · 回到未来';
  const active = page === 'audit' ? 'nav-audit' : page === 'custom' ? 'nav-custom' : 'nav-plaza';
  for (const item of document.querySelectorAll('nav a')) {
    if (item.id === active && page !== 'missing') item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  if (moveFocus) { main.focus({ preventScroll: true }); window.scrollTo(0, 0); }
}

function navigate(moveFocus, saved) {
  const route = parseHash(location.hash);
  if (route.legacy) history.replaceState(history.state, '', questionLink(route.id));
  if (route.page !== 'custom' && custom.request) {
    custom.request.abort();
    custom.request = null;
  }
  question = route.page === 'custom' ? custom.question : questions.find(item => item.id === route.id);
  page = route.page === 'question' && !question ? 'missing' : route.page;
  state = atChoice(question?.id ?? null);
  assistant = null;
  if (question && saved?.questionId === question.id && reading(question, saved).scene) state = saved;
  if (manual.open) manual.close();
  notice.textContent = '';
  draw(moveFocus);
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

  if (action === 'filter-tab') {
    plazaTab = button.dataset.value || 'all';
    draw(false);
    return;
  }
  if (action === 'quick-custom') {
    custom.input = button.dataset.value || '';
    custom.result = custom.question = null;
    location.hash = '#/custom';
    return;
  }
  if (action === 'quick-enter') {
    const targetQ = questions.find(item => item.id === button.dataset.question);
    const routeId = button.dataset.route;
    if (!targetQ || !routeId) return;
    const chosen = advance(targetQ, atChoice(targetQ.id), 'choose', routeId);
    if (!chosen.routeId) return;
    history.pushState({ houlaineReading: chosen }, '', questionLink(targetQ.id));
    question = targetQ;
    page = 'question';
    state = chosen;
    assistant = null;
    draw(true);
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
    state = atChoice(question.id);
    assistant = null;
    history.replaceState(null, '');
    draw(true);
    return;
  }
  const updated = advance(question, state, action, button.dataset.route ?? button.dataset.value);
  if (updated === state) return;
  if (action === 'choose') {
    assistant = null;
    history.pushState({ houlaineReading: updated }, '');
  } else if (updated.routeId) {
    history.replaceState({ houlaineReading: updated }, '');
  }
  state = updated;
  draw(action === 'choose' || action === 'next' || action === 'previous' || action === 'next-story');
}

function onKeydown(event) {
  if (!question || !state?.routeId || manual.open) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowRight') {
    const updated = advance(question, state, 'next');
    if (updated !== state) {
      history.replaceState({ houlaineReading: updated }, '');
      state = updated;
      draw(false);
    }
  } else if (event.key === 'ArrowLeft') {
    const updated = advance(question, state, 'previous');
    if (updated !== state) {
      history.replaceState({ houlaineReading: updated }, '');
      state = updated;
      draw(false);
    }
  }
}

async function onSubmit(event) {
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
    const [stories, auditSample] = await Promise.all([load('worldlines'), load('audit-sample')]);
    questions = stories.worldlines.map(forReading);
    audit = auditSample;
    if (history.state?.houlaineReading) history.replaceState(null, '');
    navigate(false);
    const syncHistory = () => navigate(true, history.state?.houlaineReading);
    window.addEventListener('hashchange', syncHistory);
    window.addEventListener('popstate', syncHistory);
    window.addEventListener('keydown', onKeydown);
    main.addEventListener('click', onAction);
    main.addEventListener('submit', onSubmit);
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
