const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => entities[char]);
export function sourceLink(url, label) {
  try {
    const parsed = new URL(url);
    if (['https:', 'http:'].includes(parsed.protocol)) {
      return `<a class="source-link" href="${esc(parsed.href)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="external" aria-hidden="true">↗</span></a>`;
    }
  } catch { /* No attributable external source yet. */ }
  return '<span class="muted">出处待补</span>';
}
const illustrations = { 'city-choice': 'city', 'high-school-love': 'school', 'college-major': 'major', 'roommate-friends': 'home' };
export function illustration(question) {
  const file = illustrations[question.id];
  return file ? `<img src="${import.meta.env.BASE_URL}art/${file}.webp" alt="">` : '';
}
export function topic(question) {
  return question.tag.split('·').at(-1).trim();
}
export const back = '<a class="back" href="#/">返回问题广场</a>';
