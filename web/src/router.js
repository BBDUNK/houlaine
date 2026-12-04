export function parseHash(hash) {
  if (!hash || hash === '#' || hash === '#/') return { page: 'plaza', filters: new URLSearchParams() };
  const delimiter = hash.indexOf('?');
  const path = delimiter === -1 ? hash : hash.slice(0, delimiter);
  const params = new URLSearchParams(delimiter === -1 ? '' : hash.slice(delimiter + 1));

  if (path === '' || path === '#' || path === '#/' || path === '#/plaza' || path === '#/setup') {
    return { page: 'plaza', filters: params };
  }
  if (path === '#/audit') return { page: 'audit' };
  if (path === '#/custom') return { page: 'custom', q: params.get('q') ?? '' };

  // Unified Theater route: #/w/:id (also accepts legacy #/q/:id and #/compare/:id cleanly!)
  const match = /^#\/(w|q|compare|answers|orbit)\/([^/?#]+)(?:\/([^/?#]+))?$/.exec(path);
  if (match) {
    try {
      const kind = match[1];
      const id = decodeURIComponent(match[2]);
      const branch = match[3] ? decodeURIComponent(match[3]) : undefined;
      if (kind === 'answers' || kind === 'orbit') {
        return { page: 'answers', id, branch, params };
      }
      return {
        page: 'theater',
        id,
        branch,
        params,
        legacy: kind === 'q' || kind === 'compare'
      };
    } catch { /* Malformed shared URL. */ }
  }
  return { page: 'missing' };
}

export const questionLink = id => '#/w/' + encodeURIComponent(id);

export function shareBlindLink(id) {
  return '#/w/' + encodeURIComponent(id) + '?pick=1';
}

export function theaterLink(item, params = {}) {
  const search = params instanceof URLSearchParams
    ? new URLSearchParams(params)
    : new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null));
  const query = search.toString();
  return '#/w/' + encodeURIComponent(item.id) + (query ? '?' + query : '');
}

export const comparisonLink = theaterLink;

export function answersLink(id) {
  return '#/answers/' + encodeURIComponent(id);
}

export function plazaLink(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([k, v]) => v && !(k === 'stage' && v === 'all'))
  ).toString();
  return '#/' + (query ? '?' + query : '');
}
