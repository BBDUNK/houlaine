import { questionLink } from '../router.js';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => entities[char]);

export function sourceLink(url, label, style = 'source-link') {
  try {
    const parsed = new URL(url);
    if (['https:', 'http:'].includes(parsed.protocol)) {
      return `<a class="${style}" href="${esc(parsed.href)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="external" aria-hidden="true">↗</span></a>`;
    }
  } catch { /* No attributable external source yet. */ }
  return '<span class="muted">出处待补</span>';
}

export const back = '<a class="back" data-return-plaza href="#/plaza">← 返回世界线广场</a>';
export const backToChoice = id => `<a class="back" href="${esc(questionLink(id))}">← 返回选路</a>`;
