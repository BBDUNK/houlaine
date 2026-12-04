import { esc, illustration, back } from './common.js';
export function choiceView(q) {
  return `<div class="crumb">${back}</div>
    <section class="choice-layout">
      <div class="choice-aside">${illustration(q)}</div>
      <div class="choice-copy">
        <p class="eyebrow"><span class="rule"></span>${esc(q.tag)}</p>
        <h1>${esc(q.title)}</h1><p class="premise">${esc(q.premise)}</p>
        <h2 class="prompt">你想先看看哪条路？</h2>
        <div class="choices">${q.routes.map(route => `<button class="choice" data-action="choose" data-route="${esc(route.id)}">${esc(route.actionLabel)}</button>`).join('')}</div>
      </div>
    </section>`;
}
