export function parseHash(hash) {
  if (['', '#', '#/'].includes(hash)) return { page: 'plaza' };
  if (hash === '#/audit') return { page: 'audit' };
  const match = /^#\/q\/([^/?#]+)$/.exec(hash);
  if (match) {
    try { return { page: 'question', id: decodeURIComponent(match[1]) }; }
    catch { /* Malformed shared URL. */ }
  }
  return { page: 'missing' };
}
export const questionLink = id => '#/q/' + encodeURIComponent(id);
