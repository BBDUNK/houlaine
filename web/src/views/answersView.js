import { back, esc, sourceLink } from './common.js';

export function answersView(collection) {
  return `<div class="theater-page">
    <div class="theater-crumb">${back}</div>
    <header class="theater-header">
      <span class="pill-tag">知乎原答索引 · 左右对照速览</span>
      <h1>${esc(collection.title)}</h1>
      <p class="theater-premise">${esc(collection.premise)}</p>
    </header>
    <div class="answers-columns">
      ${collection.branches.map((branch, idx) => {
        const tone = idx % 2 === 0 ? 'a' : 'b';
        return `<section class="answers-lane answers-lane--${tone}" aria-label="${esc(branch.name)}">
          <div class="answers-lane-head">
            <span class="lane-dot lane-dot--${tone}" aria-hidden="true"></span>
            <h2>${esc(branch.name)}</h2>
            <span class="meta-text">${branch.answers.length} 篇原答</span>
          </div>
          <div class="answers-stack">
            ${branch.answers.map(ans => `<article class="answer-card">
              <div class="answer-card-meta">
                <strong>${esc(ans.author)}</strong>
                <span>编辑导读</span>
              </div>
              <h3>${esc(ans.title)}</h3>
              <p>${esc(ans.summary)}</p>
              ${sourceLink(ans.url, ans.url.includes('/answer/') ? '阅读知乎原回答' : '阅读知乎原文')}
            </article>`).join('')}
          </div>
        </section>`;
      }).join('')}
    </div>
  </div>`;
}
