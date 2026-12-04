import './styles/tokens.css';
import './styles/app.css';
import { parseHash } from './router.js';
import { advance, atChoice } from './store.js';
import { shareQuestion } from './share.js';
import { plazaView } from './views/plazaView.js';
import { choiceView } from './views/choiceView.js';
import { storyView } from './views/storyView.js';
import { auditView } from './views/auditView.js';
import { notFoundView } from './views/notFoundView.js';

const main = document.querySelector('main');
const notice = document.querySelector('#notice');
const manual = document.querySelector('#manual');
let questions, audit, page, question, state, noticeTimer;

function draw(moveFocus = true) {
  let title = '问题广场';
  if (page === 'plaza') main.innerHTML = plazaView(questions);
  if (page === 'audit') { main.innerHTML = auditView(audit); title = 'AI 取材手记'; }
  if (page === 'missing') { main.innerHTML = notFoundView(); title = '未收录的问题'; }
  if (page === 'question') {
    const next = questions[(questions.indexOf(question) + 1) % questions.length];
    main.innerHTML = state.routeId ? storyView(question, state, next) : choiceView(question);
    title = question.title;
  }
  document.title = title + ' · 后来呢';
  const active = page === 'audit' ? 'nav-audit' : 'nav-plaza';
  for (const item of document.querySelectorAll('nav a')) {
    if (item.id === active && page !== 'missing') item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  if (moveFocus) { main.focus({ preventScroll: true }); window.scrollTo(0, 0); }
}

function navigate(moveFocus) {
  const route = parseHash(location.hash);
  question = questions.find(item => item.id === route.id);
  page = route.page === 'question' && !question ? 'missing' : route.page;
  state = atChoice(question?.id ?? null);
  if (manual.open) manual.close();
  notice.textContent = '';
  draw(moveFocus);
}
async function onAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button || !question || button.disabled) return;
  const action = button.dataset.action;
  if (action === 'share') {
    const context = state;
    const result = await shareQuestion(question, location, navigator);
    if (context !== state) return;
    if (result.status === 'copied') {
      clearTimeout(noticeTimer);
      notice.textContent = '已复制邀请文案和本题链接';
      noticeTimer = setTimeout(() => { notice.textContent = ''; }, 3200);
    } else if (result.status === 'manual') {
      const field = manual.querySelector('textarea');
      field.value = result.invitation;
      manual.showModal();
      field.focus();
      field.select();
    }
    return;
  }
  state = advance(question, state, action, button.dataset.route);
  draw();
}

async function load(name) {
  const response = await fetch(import.meta.env.BASE_URL + 'data/' + name + '.json');
  if (!response.ok) throw new Error(name);
  return response.json();
}
async function start() {
  try {
    const [stories, auditSample] = await Promise.all([load('stories'), load('audit-sample')]);
    questions = stories.questions;
    audit = auditSample;
    navigate(false);
    window.addEventListener('hashchange', () => navigate(true));
    main.addEventListener('click', onAction);
  } catch {
    main.innerHTML = '<section class="empty"><h1>故事集加载失败</h1><p>请检查网络连接，再重新打开。</p><button class="primary">重新加载</button></section>';
    main.querySelector('button').onclick = () => location.reload();
  }
}
document.querySelector('#skip').onclick = event => { event.preventDefault(); main.focus(); };
start();
