import { esc, sourceLink } from './common.js';
import voteSnapshot from '../dot-votes.js';

const tones = ['blue', 'jade', 'amber', 'violet'];
const safeTone = tone => tones.includes(tone) ? tone : 'blue';
export function galaxyRow({ title, href, tone, action, value }) {
  const body = `<span class="route-galaxy route-planet--${safeTone(tone)}" aria-hidden="true"></span><span>${esc(title)}</span><span class="compact-chevron" aria-hidden="true">›</span>`;
  return `<li>${action
    ? `<button type="button" class="journey-suggestion surface compact-galaxy" data-action="${esc(action)}" data-route="${esc(value)}">${body}</button>`
    : `<a class="journey-suggestion surface compact-galaxy" href="${esc(href)}">${body}</a>`}</li>`;
}
export function sourceKey(url) {
  try {
    const u = new URL(url);
    const match = u.origin === 'https://www.zhihu.com' && /^\/question\/\d+\/answer\/\d+\/?$/.test(u.pathname)
      || u.origin === 'https://zhuanlan.zhihu.com' && /^\/p\/\d+\/?$/.test(u.pathname);
    return match && !u.username && !u.password ? u.origin + u.pathname.replace(/\/$/, '') : '';
  } catch { return ''; }
}
export function votesFor(person, snapshot = voteSnapshot) {
  const count = snapshot[sourceKey(person.sourceUrl ?? person.url)] ?? person.voteUpCount;
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
}
export function sortAuthors(people, snapshot = voteSnapshot) {
  return [...people].sort((a,b) => (votesFor(b, snapshot) ?? -1) - (votesFor(a, snapshot) ?? -1));
}
export function wholeStory(person) {
  const paragraphs = (person.scenes ?? []).flatMap(scene => String(scene.text ?? '').split(/\n\s*\n/))
    .map(p => p.trim()).filter(Boolean);
  const evidence = new Map();
  for (const scene of person.scenes ?? []) {
    const quote = scene.evidenceQuote?.trim();
    if (quote && !evidence.has(quote)) evidence.set(quote, scene.evidenceUrl || person.sourceUrl);
  }
  if (person.followUp?.quote?.trim()) {
    const quote = person.followUp.quote.trim();
    if (!evidence.has(quote)) evidence.set(quote, person.followUp.url || person.sourceUrl);
  }
  return { paragraphs, evidence: [...evidence].map(([quote,url])=>({quote,url})) };
}
const n = new Intl.NumberFormat('zh-CN');
export function authorCards(people, { open, nextHref, nextAction, galaxyHref, previousGalaxyHref, planetHref, backAction, followupHref, editorial = false, readingMode } = {}) {
  const columns = sortAuthors(people).map(person => {
    const count = votesFor(person);
    const { paragraphs, evidence } = (editorial || readingMode)
      ? { paragraphs: String(person.summary ?? '').split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean), evidence:typeof person.evidence==='string' && sourceKey(person.url) ? [{quote:person.evidence,url:person.url}] : [] }
      : wholeStory(person);
    const url = person.sourceUrl ?? person.url;
    const originalLabel = url?.includes('/answer/') ? '知乎原答' : '知乎原文';
    const badge = (person.author ?? '').trim().slice(0,1) || '知';
    const preview = paragraphs[0];
    const modeLabel = readingMode==='zhida' ? '知乎直答整理 · 非全文' : readingMode ? '基于知乎材料的 AI 整理 · 非全文' : editorial ? '编辑导读' : 'AI 整理';
    const isOpen = open != null && open === person.id;
    const next = nextHref?.(person);
    const single = planetHref?.(person);
    const followup=followupHref?.(person);
    return `<li><details class="compact-answer"${isOpen?' open':''} data-author-id="${esc(person.id)}"${single ? ` data-planet-href="${esc(single)}" data-galaxy-href="${esc(galaxyHref)}"` : ''}>
      <summary><span class="compact-planet" aria-hidden="true">${esc(badge)}</span><span class="compact-author-text"><strong>${esc(person.author)}</strong>
      ${(editorial || readingMode) && person.title ? `<span class="compact-answer-title">${esc(person.title)}</span>` : ''}
      ${count === null ? '' : `<span class="compact-votes">${n.format(count)} 赞同</span>`}
      ${preview ? `<span class="compact-excerpt">${esc(preview)}</span>` : ''}</span>
      <span class="compact-expand" aria-hidden="true"></span></summary>
      <div class="compact-story">
        ${paragraphs.map(p=>`<p class="story-text">${esc(p)}</p>`).join('')}
        ${evidence.length ? `<details class="compact-evidence"><summary>原文依据</summary>${evidence.map(({quote,url:src})=>`<blockquote>${esc(quote)}${sourceKey(src) && sourceKey(src)!==sourceKey(url) ? sourceLink(src,'对应原文') : ''}</blockquote>`).join('')}</details>` : ''}
        <div class="compact-sources"><span>${modeLabel}</span>${sourceLink(url, originalLabel)}</div>
        <div class="compact-story-actions">
          ${previousGalaxyHref ? `<a class="secondary" href="${esc(previousGalaxyHref)}">返回上一个星系</a>`
            : backAction ? `<button class="secondary" type="button" data-action="${esc(backAction)}">返回上一个星系</button>` : ''}
        ${next ? `<a class="primary compact-next" href="${esc(next)}">前往下一个星系</a>`
          : nextAction ? `<button class="primary compact-next" type="button" data-action="${esc(nextAction)}" data-author="${esc(person.id)}">前往下一个星系</button>` : followup ? `<a class="primary" href="${esc(followup)}">继续追问</a>` : ''}
        </div>
      </div>
    </details></li>`;
  });
  return `<ul class="compact-author-list surface" aria-label="答主回答">${columns.join('')}</ul>`;
}