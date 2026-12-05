const paths = {
  graph: 'M5 12h5m0 0V5h8m-8 7v7h8 M3 10h4v4H3z M17 3h4v4h-4z M17 17h4v4h-4z',
  search: 'M20 20l-4.5-4.5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  bookmark: 'M6 4h12v17l-6-4-6 4z',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  outside: 'M13 4h7v7m0-7L10 14 M9 6H5v13h13v-4',
  grid: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1',
  swap: 'M3 8h17l-4-4M21 16H4l4 4',
  pen: 'M4 20l5-1L20 8l-4-4L5 15z',
  book: 'M3 5c4-1 6-1 9 1 3-2 5-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z M12 6v14',
  check: 'M4 12l5 5L20 6',
  link: 'M9 14l6-6 M8 16l-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0 M16 8l1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0',
};
export const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
export const esc = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export function original(url, text = '去知乎读原文') {
  try {
    const u = new URL(url);
    if (u.protocol === 'https:' && ['www.zhihu.com', 'zhuanlan.zhihu.com'].includes(u.hostname))
      return `<a class="source" target="_blank" rel="noopener noreferrer" href="${esc(u.href)}">${text} ${icon('outside', 14)}</a>`;
  } catch {
    /* No external source to link. */
  }
  return '';
}
export const avatar = (name, color = 0) =>
  `<span class="avatar tone-${color % 4}" aria-hidden="true">${esc(Array.from(name)[0]?.toUpperCase())}</span>`;
export const findLink = (q = '', category = '') =>
  '#/find?' + new URLSearchParams(Object.entries({ q, category }).filter(([, v]) => v));
export const inputBox = (value, hint) =>
  `<form class="searchbox" role="search" data-search>${icon('search')}<input type="search" name="q" value="${esc(value)}" maxlength="160" aria-label="搜索问题、答主或原句" placeholder="${hint}"><button type="submit">搜索</button></form>`;
