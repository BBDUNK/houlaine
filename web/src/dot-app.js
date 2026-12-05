import { current, fromHash, normalize, starting, toHash, transition } from './dot-route.js';
import { renderDot } from './dot-view.js';
import votes from './dot-votes.js';
import './dot.css';

const root = document.querySelector('#dot-app');
const storageKey = 'houlaine.dot.reader.v1';
const readSaved = () => {
  try { return JSON.parse(localStorage.getItem(storageKey)); } catch { return null; }
};
const setSaved = () => {
  try { localStorage.setItem(storageKey, JSON.stringify({ state, y: window.scrollY })); } catch { /* browsing still works */ }
};
const saved = readSaved();
const deep = fromHash(location.hash);
const matchesPage = candidate => candidate && (!deep || toHash(candidate) === location.hash);
const entrySnapshot = history.state?.dot;
const resume = matchesPage(entrySnapshot) ? entrySnapshot : matchesPage(saved?.state) ? saved.state : null;
let state = resume ? normalize(resume) : deep ?? starting();
let scrollTimer;
const paint = () => { root.innerHTML = renderDot(state, votes); };
function focus(selector, top = false) {
  if (top) window.scrollTo(0, 0);
  const el = root.querySelector(selector);
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({ block: 'nearest' });
}
function markHistory(replace, y = 0) {
  const next = { ...history.state, dot: state, dotY: y };
  if (replace) history.replaceState(next, '', toHash(state));
  else history.pushState(next, '', toHash(state));
}
history.scrollRestoration = 'manual';
paint();
const y = resume === entrySnapshot ? history.state?.dotY : resume ? saved.y : 0;
markHistory(true, Number.isFinite(y) ? y : 0);
if (Number.isFinite(y)) requestAnimationFrame(() => window.scrollTo(0, y));
root.addEventListener('click', event => {
  const btn = event.target.closest('button[data-action]');
  if (!btn || !root.contains(btn)) return;
  const { action, value } = btn.dataset;
  const next = transition(state, action, value);
  if (next === state) return;
  markHistory(true, window.scrollY);
  state = next;
  markHistory(!['reveal','advance','back','alternate'].includes(action));
  paint();
  if (['reveal','advance','back','alternate'].includes(action)) focus('#dot-question', true);
  else if (action === 'pick') focus('#dot-answer-' + CSS.escape(value));
  else focus('.dot-card-button');
  setSaved();
});
function restore() {
  const route = fromHash(location.hash);
  if (!route && !['','#/','#/dot'].includes(location.hash)) return;
  const snapshot = history.state?.dot;
  state = snapshot && toHash(snapshot) === (location.hash || '#/') ? normalize(snapshot) : route ?? starting();
  paint();
  focus('#dot-question', true);
  if (snapshot && Number.isFinite(history.state.dotY)) window.scrollTo(0, history.state.dotY);
  setSaved();
}
let popHash;
window.addEventListener('popstate', () => {
  popHash = location.hash;
  restore();
  window.setTimeout(() => { popHash = undefined; }, 0);
});
window.addEventListener('hashchange', () => {
  if (popHash !== location.hash) restore();
});
function savePosition() {
  if (location.hash && location.hash !== toHash(state)) return;
  markHistory(true, window.scrollY);
  setSaved();
}
window.addEventListener('pagehide', savePosition);
window.addEventListener('scroll', () => {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(savePosition, 140);
}, { passive: true });
