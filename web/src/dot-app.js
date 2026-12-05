import { current, fromHash, normalize, starting, transition } from './dot-route.js';
import { renderDot } from './dot-view.js';
import votes from './dot-votes.js';
import './dot.css';

const root = document.querySelector('#dot-app');
const storageKey = 'houlaine.dot.reader.v1';
const readSaved = () => {
  try { return JSON.parse(localStorage.getItem(storageKey)); } catch { return null; }
};
const writeSaved = () => {
  try { localStorage.setItem(storageKey, JSON.stringify({ state, y: window.scrollY })); } catch { /* browsing still works */ }
};
const saved = readSaved();
const deep = fromHash(location.hash);
const last = saved?.state?.stops?.at(-1);
const deepStop = deep?.stops[0];
const sameDeep = Boolean(deepStop && last?.galaxy === deepStop.galaxy &&
  last?.person === deepStop.person && last?.showNext === deepStop.showNext);
let state = deep && !sameDeep ? deep : saved?.state ? normalize(saved.state) : starting();
let scrollTimer;
const paint = () => { root.innerHTML = renderDot(state, votes); };
function focus(selector, top = false) {
  if (top) window.scrollTo(0, 0);
  const el = root.querySelector(selector);
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({ block: 'nearest' });
}
paint();
if ((!deep || sameDeep) && Number.isFinite(saved?.y)) {
  requestAnimationFrame(() => window.scrollTo(0, saved.y));
}
root.addEventListener('click', event => {
  const btn = event.target.closest('button[data-action]');
  if (!btn || !root.contains(btn)) return;
  const { action, value } = btn.dataset;
  const next = transition(state, action, value);
  if (next === state) return;
  state = next;
  paint();
  if (action === 'advance' || action === 'back') focus('#dot-question', true);
  else if (action === 'reveal') focus('.dot-next');
  else if (action === 'pick') focus('#dot-answer-' + CSS.escape(value));
  else focus('.dot-card-button');
  writeSaved();
});
window.addEventListener('hashchange', () => {
  const next = fromHash(location.hash);
  if (!next) return;
  state = next;
  paint();
  focus(current(state).stop.showNext ? '.dot-next' : '#dot-question', true);
  writeSaved();
});
window.addEventListener('pagehide', writeSaved);
window.addEventListener('scroll', () => {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(writeSaved, 140);
}, { passive: true });
