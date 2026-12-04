export function parseHash(hash) {
  if (['', '#', '#/'].includes(hash)) return { page: 'journey' };
  if (hash === '#/plaza') return { page: 'plaza' };
  if (hash === '#/audit') return { page: 'audit' };
  if (hash === '#/custom') return { page: 'custom' };
  const delimiter = hash.indexOf('?');
  const path = delimiter === -1 ? hash : hash.slice(0, delimiter);
  const match = /^#\/(w|q|answers|orbit)\/([^/?#]+)(?:\/([^/?#]+))?$/.exec(path);
  if (match) {
    try {
      const params = new URLSearchParams(delimiter === -1 ? '' : hash.slice(delimiter + 1));
      const kind = match[1];
      return {
        page: ['answers', 'orbit'].includes(kind) ? kind : 'question',
        id: decodeURIComponent(match[2]),
        branch: match[3] ? decodeURIComponent(match[3]) : undefined,
        gender: ['answers', 'orbit'].includes(kind) ? params.get('gender') : null,
        person: params.get('person'),
        stage: params.get('stage'),
        legacy: kind === 'q',
      };
    }
    catch { /* Malformed shared URL. */ }
  }
  return { page: 'missing' };
}
export const questionLink = id => '#/w/' + encodeURIComponent(id);
export function orbitLink(item, branch, gender, person) {
  const root = '#/orbit/' + encodeURIComponent(item.id);
  return root + (branch ? '/' + encodeURIComponent(branch) : '') + planetQuery(gender, person);
}

export function readingLink(item, route, narrator, scene) {
  const params = new URLSearchParams();
  if (narrator) params.set('person', narrator.id);
  if (scene?.stage) params.set('stage', scene.stage);
  return branchLink(item, route.id) + (params.size ? '?' + params : '');
}

function planetQuery(gender, person) {
  const params = new URLSearchParams();
  if (gender) params.set('gender', gender);
  if (person) params.set('person', person);
  const query = params.toString();
  return query ? '?' + query : '';
}

export const branchLink = (item, branch, gender, person) => {
  const root = item.format === 'answers' ? '#/answers/' + encodeURIComponent(item.id) : questionLink(item.id);
  const path = branch ? root + '/' + encodeURIComponent(branch) : root;
  return item.format === 'answers' ? path + planetQuery(gender, person) : path;
};
