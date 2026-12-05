import { esc, sourceLink } from './common.js';

export function galaxyIcon(tone) {
  return `<span class="route-galaxy route-planet--${esc(tone)}" aria-hidden="true"></span>`;
}

export function networkView({ galaxy, person, root, href, next, following }) {
  if (!person) return `<section class="network-page">
    <a class="back" href="#/journey">← 返回推荐与续读</a>
    <header class="network-head">${galaxyIcon(galaxy.tone)}<h1>${esc(galaxy.title)}</h1></header>
    <h2>选一位答主</h2>
    <ul class="network-list">${galaxy.people.map(item => `<li><a class="journey-suggestion surface" href="${root}/${item.id}">
      <span class="route-planet route-planet--${esc(galaxy.tone)}" aria-hidden="true"></span>
      <span><strong>${esc(item.author)}</strong><small>${esc(item.title)}</small></span>
    </a></li>`).join('')}</ul>
  </section>`;

  if (next) return `<section class="network-page">
    <a class="back" href="${href}">← 返回 ${esc(person.author)} 的故事</a>
    <header class="page-head"><h1>读完这一站，接下来呢？</h1></header>
    <p class="network-end surface"><strong>${esc(person.author)}写到的最后处境</strong>${esc(person.end.text)}</p>
    ${following.length ? `<h2>从这个处境接着看</h2><ul class="network-list">${following.map(item => `<li><a class="journey-suggestion surface" href="#/network/${item.id}">${galaxyIcon(item.tone)}<span>${esc(item.title)}</span></a></li>`).join('')}</ul>`
      : '<p class="network-meta">目前没有核实能从这里接上的下一站。</p>'}
    <a class="secondary network-return" href="${root}" data-journey-back>回这个星系，看另一位答主</a>
  </section>`;

  return `<div class="network-page">
    <a class="back" href="${root}" data-journey-back>← 返回星系</a>
    <article class="network-story surface">
      <header>
        <p class="network-meta">${esc(person.author)} · AI 根据知乎原答整理</p>
        <h1>${esc(person.title)}</h1>
        <p class="network-meta">${esc(person.start)}</p>
      </header>
      ${person.story.map(paragraph => `<p class="story-text">${esc(paragraph)}</p>`).join('')}
      ${sourceLink(person.source, '查看知乎原答')}
      <div class="button-row network-actions"><a class="primary" href="${href}/next">读完了，看看接下来 <span aria-hidden="true">→</span></a></div>
    </article>
  </div>`;
}
