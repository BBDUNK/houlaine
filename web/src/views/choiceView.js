import { esc, illustration, back } from './common.js';
export function choiceView(q) {
  const art = illustration(q);
  return `<div class="crumb">${back}</div>
    <section class="choice-layout${art ? '' : ' choice-layout--plain'}">
      ${art ? `<div class="choice-aside">${art}</div>` : ''}
      <div class="choice-copy">
        <p class="eyebrow"><span class="rule"></span>${esc(q.tag)}</p>
        <h1>${esc(q.title)}</h1><p class="premise">${esc(q.premise)}</p>
        <h2 class="prompt">你想先看看哪条世界线？</h2>
        <div class="choices">${q.routes.map(route => `<button class="choice" data-action="choose" data-route="${esc(route.id)}">${esc(route.actionLabel)}${route.narrators.length > 1 ? `<small>${route.narrators.length} 位讲述者</small>` : ''}</button>`).join('')}</div>
      </div>
    </section>`;
}
