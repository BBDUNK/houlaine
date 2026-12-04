export function parseHash(hash) {
  if (['', '#', '#/'].includes(hash)) return { page: 'plaza' };
  if (hash === '#/audit') return { page: 'audit' };
  if (hash === '#/custom') return { page: 'custom' };
  const match = /^#\/(w|q)\/([^/?#]+)$/.exec(hash);
  if (match) {
    try { return { page: 'question', id: decodeURIComponent(match[2]), legacy: match[1] === 'q' }; }
    catch { /* Malformed shared URL. */ }
  }
  return { page: 'missing' };
}
export const questionLink = id => '#/w/' + encodeURIComponent(id);
