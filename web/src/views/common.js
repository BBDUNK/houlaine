const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => entities[char]);

export function sourceLink(url, label, className = 'source-link') {
  try {
    const parsed = new URL(url);
    if (['https:', 'http:'].includes(parsed.protocol)) {
      return `<a class="${className}" href="${esc(parsed.href)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="external" aria-hidden="true">↗</span></a>`;
    }
  } catch { /* No attributable external source yet. */ }
  return '<span class="muted">出处待补</span>';
}

export function kanshanImg(pose = 'idle', alt = '刘看山') {
  const safe = ['greet', 'idle', 'laptop', 'sway'].includes(pose) ? pose : 'idle';
  return `<img src="${import.meta.env.BASE_URL}kanshan/${safe}.gif" alt="${esc(alt)}" width="56" height="56">`;
}

export function paragraphs(text, className = 'prose') {
  return String(text ?? '')
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => `<p class="${className}">${esc(p)}</p>`)
    .join('');
}

export function firstParagraph(text) {
  return String(text ?? '').split(/\n\s*\n/)[0]?.trim() ?? '';
}

export const back = '<a class="back" href="#/">← 返回世界线广场</a>';
