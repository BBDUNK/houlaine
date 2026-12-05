import { bridgeCopy, current, getGalaxy, sortPeople, sourceUrl, vote } from './dot-route.js';

const esc = (s = '') => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const shortNames = { shenzhen: '深圳去留', housing: '住房', commute: '通勤' };
const n = new Intl.NumberFormat('zh-CN');
const galaxyMark = '<svg aria-hidden="true" viewBox="0 0 32 32" class="dot-glyph dot-glyph-galaxy"><ellipse cx="16" cy="16" rx="14" ry="6.6" transform="rotate(-33 16 16)" fill="none" stroke="currentColor" stroke-width="1.55"/><ellipse cx="16" cy="16" rx="10" ry="4" transform="rotate(-33 16 16)" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".7"/><circle cx="16" cy="16" r="2.5" fill="currentColor"/><circle cx="26" cy="6" r="1.5" fill="currentColor"/></svg>';
const planetMark = '<svg aria-hidden="true" viewBox="0 0 28 28" class="dot-glyph dot-glyph-planet"><circle cx="14" cy="14" r="8.5" fill="currentColor" opacity=".19"/><circle cx="14" cy="14" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 15c4-3 8-1 12-3M9 18c3-1 6-1 9-2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>';

export function renderDot(state, snapshot = {}) {
  const { stop, context } = current(state);
  const { galaxy, person } = context;
  const trail = state.stops.length < 2 ? '' : '<nav class="dot-trail" aria-label="走过的问题">' + state.stops.map((s, i) => {
    const label = esc(shortNames[s.galaxy] || getGalaxy(s.galaxy).galaxy.title);
    return i < state.stops.length - 1 ? `<button type="button" data-action="back" data-value="${i}">${label}</button><span aria-hidden="true">›</span>`
      : `<span aria-current="step">${label}</span>`;
  }).join('') + '</nav>';
  const title = state.active
    ? `<h1 class="dot-question" id="dot-question" tabindex="-1">${galaxyMark}<span>${esc(galaxy.title)}</span></h1>`
    : `<h1 class="dot-question" id="dot-question" tabindex="-1"><button class="dot-entry" type="button" data-action="enter" aria-expanded="false" aria-controls="dot-answers">${galaxyMark}<span>${esc(galaxy.title)}</span><span class="dot-chevron" aria-hidden="true">›</span></button></h1>`;
  const answers = state.active ? sortPeople(galaxy.people, snapshot).map(item => {
    const open = item.id === person?.id;
    const count = vote(item, snapshot);
    const url = sourceUrl(item.source);
    const storyId = 'dot-story-' + esc(item.id);
    const buttonId = 'dot-answer-' + esc(item.id);
    const detail = open ? `<div id="${storyId}" class="dot-story" role="region" aria-labelledby="${buttonId}">
      ${item.story.map(p => '<p>' + esc(p) + '</p>').join('')}
      <div class="dot-source"><span>AI 整理</span>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">知乎原答 ↗</a>` : ''}</div>
      ${stop.showNext ? '' : '<button class="dot-primary" type="button" data-action="reveal">读完了，看下一站</button>'}
      ${stop.showNext ? `<section class="dot-next" tabindex="-1" aria-label="下一站">${context.following.filter(g => !state.stops.some(s => s.galaxy === g.id)).length
        ? `<p>${esc(bridgeCopy[item.id] ?? item.end.text)}</p>${context.following.filter(g => !state.stops.some(s => s.galaxy === g.id)).map(g => `<button class="dot-next-option" type="button" data-action="advance" data-value="${esc(g.id)}">${galaxyMark}<span><span class="dot-next-tag">下一站 · 其他答主</span>${esc(g.title)}</span><span class="dot-chevron" aria-hidden="true">›</span></button>`).join('')}`
        : '<p>暂时没有能接上的下一站。</p>'}
        <button class="dot-quiet" type="button" data-action="alternate">换一位答主</button>
      </section>` : ''}
    </div>` : `<div id="${storyId}" hidden></div>`;
    return `<li class="dot-answer${open ? ' is-open' : ''}"><button id="${buttonId}" class="dot-card-button" type="button" data-action="pick" data-value="${esc(item.id)}" aria-expanded="${open}" aria-controls="${storyId}">
      ${planetMark}<span class="dot-card-text"><strong>${esc(item.title)}</strong><span class="dot-meta">${esc(item.author)}${count === null ? '' : ' · ' + n.format(count) + ' 赞同'}</span></span><span class="dot-card-mark" aria-hidden="true">${open ? '−' : '+'}</span>
    </button>${detail}</li>`;
  }).join('') : '';
  return `<div class="dot-wrap"><header class="dot-header"><span class="dot-brand">知径</span>${trail}</header><main class="dot-main">
    ${title}<ul id="dot-answers" class="dot-answers" aria-label="答主回答"${state.active ? '' : ' hidden'}>${answers}</ul>
  </main></div>`;
}
