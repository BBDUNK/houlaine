import { esc } from './common.js';
import {answerLead,answerReader,storedExcerpt,voteLabel} from '../answerReader.js';
import voteSnapshot from '../dot-votes.js';

export const experienceNextLabel = '沿这段经历继续看看';

const tones = ['blue', 'jade', 'amber', 'violet'];
const safeTone = tone => tones.includes(tone) ? tone : 'blue';
export function galaxyRow({ title, href, tone, action, value, reason, pilot = false }) {
  const body = `<span class="route-galaxy route-planet--${safeTone(tone)}" aria-hidden="true"></span><span class="compact-galaxy-copy"><span>${esc(title)}</span>${reason ? `<span class="compact-why"><b>推荐理由</b> ${esc(reason)}</span>` : ''}</span><span class="compact-chevron" aria-hidden="true">›</span>`;
  return `<li>${action
    ? `<button type="button" class="journey-suggestion surface compact-galaxy${pilot?' dot-next-option':''}" data-action="${esc(action)}" ${pilot?'data-value':'data-route'}="${esc(value)}">${body}</button>`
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
export function authorCards(people, { open, nextHref, nextAction, galaxyHref, previousGalaxyHref, planetHref, backAction, editorial = false, readingMode, topicTitle, nextLabel = '前往下一个问题' } = {}) {
  const columns = sortAuthors(people).map(person => {
    const count = votesFor(person);
    const { paragraphs, evidence } = (editorial || readingMode)
      ? { paragraphs: String(person.summary??'').split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean), evidence:typeof person.evidence==='string' && sourceKey(person.url) ? [{quote:person.evidence,url:person.url}] : [] }
      : wholeStory(person);
    const url = person.sourceUrl ?? person.url;
    const badge = (person.author ?? '').trim().slice(0,1) || '知';
    const excerpt=storedExcerpt(url,evidence.find(row=>sourceKey(row.url)&&sourceKey(row.url)===sourceKey(url))?.quote || person.excerpt);
    const hint=url?.includes('zhuanlan.zhihu.com') ? (person.title || topicTitle) : (topicTitle || person.title);
    const editorialGuide = (Array.isArray(person.readingGuide) ? person.readingGuide : [person.readingGuide]).filter(Boolean);
    const noText = url ? '此条仅收录原文链接，正文请在知乎查看。' : '此条暂无可显示的正文。';
    const guide = paragraphs.length ? paragraphs : editorialGuide.length || excerpt ? [] : [noText];
    const preview = answerLead(paragraphs.length ? paragraphs : editorialGuide, excerpt ? '原帖摘录：'+excerpt+'…' : noText);
    const guideLabel=person.format || (readingMode==='archive'?'编辑导读 · 非答主全文':readingMode==='zhida'?'知乎直答整理 · 非全文':readingMode?'基于知乎材料的 AI 整理 · 非全文':editorial?'亲历整理 · 非答主全文':'AI 整理 · 非答主全文');
    const isOpen = open != null && open === person.id;
    const next = nextHref?.(person);
    const single = planetHref?.(person);
    return `<li><details class="compact-answer"${isOpen?' open':''} data-author-id="${esc(person.id)}"${single ? ` data-planet-href="${esc(single)}" data-galaxy-href="${esc(galaxyHref)}"` : ''}>
      <summary><span class="compact-planet" aria-hidden="true">${esc(badge)}</span><span class="compact-author-text"><strong>${esc(person.author)}</strong>
      ${(editorial || readingMode) && person.title ? `<span class="compact-answer-title">${esc(person.title)}</span>` : ''}
      <span class="compact-votes answer-vote-label">${voteLabel(count)}</span>
      <span class="answer-card-preview compact-excerpt">${esc(preview)}</span></span>
      <span class="compact-expand" aria-hidden="true"></span></summary>
      <div class="compact-story">
        ${editorialGuide.length ? `<aside class="answer-guide" aria-label="编辑阅读提示"><strong>编辑阅读提示</strong>${editorialGuide.map(p=>`<p class="story-text">${esc(p)}</p>`).join('')}</aside>` : ''}
        ${answerReader({url,hint,author:person.author,excerpt,count,guide,guideLabel})}
        <div class="compact-story-actions">
          ${previousGalaxyHref ? `<a class="secondary" href="${esc(previousGalaxyHref)}">返回上一个问题</a>`
            : backAction ? `<button class="secondary" type="button" data-action="${esc(backAction)}">返回上一个问题</button>` : ''}
        ${next ? `<a class="primary compact-next" href="${esc(next)}">${esc(nextLabel)}</a>`
          : nextAction ? `<button class="primary compact-next" type="button" data-action="${esc(nextAction)}" data-author="${esc(person.id)}">${esc(nextLabel)}</button>` : ''}
        </div>
      </div>
    </details></li>`;
  });
  return `<ul class="compact-author-list surface" aria-label="答主回答">${columns.join('')}</ul>`;
}
export function nextQuestionRows(choices) {
  return choices.length
    ? `<section aria-label="选择下一站"><ul class="compact-galaxies">${choices.map((choice,index) => {
      return galaxyRow({ ...choice, tone: tones[index] });
    }).join('')}</ul></section>`
    : '<p class="compact-no-next">暂时没有与这段经历相关的下一题。</p>';
}
