export function parseHash(hash) {
  if (['', '#', '#/'].includes(hash)) return { page: 'home' };
  if (['#/journey', '#/journey/recommendations'].includes(hash)) return { page: 'recommendations' };
  if (hash === '#/random') return { page: 'random' };
  if (hash === '#/setup') return { page: 'setup' };
  if (hash === '#/setup?edit=1') return { page: 'setup', edit:true };
  if (hash === '#/report') return { page:'report' };
  if (hash === '#/audit') return { page: 'audit' };
  if (hash === '#/custom') return { page: 'custom' };
  const delimiter = hash.indexOf('?');
  const path = delimiter === -1 ? hash : hash.slice(0, delimiter);
  const params = new URLSearchParams(delimiter === -1 ? '' : hash.slice(delimiter + 1));
  if (path === '#/ask') return { page: 'ask', about: params.get('about'), topic:params.get('topic'), fromBranch:params.get('branch'), from:params.get('from'), prompt:params.get('prompt'), live:params.get('live')==='1' };
  if (path === '#/plaza') return { page: 'plaza', filters: params };
  const network = /^#\/network\/([a-z-]+)(?:\/([a-z-]+)(\/next)?)?$/.exec(path);
  if (network) return { page: 'network', id: network[1], person: network[2], next: Boolean(network[3]) };
  const match = /^#\/(w|q|answers|orbit|compare)\/([^/?#]+)(?:\/([^/?#]+))?$/.exec(path);
  if (match) {
    try {
      const kind = match[1];
      const id = decodeURIComponent(match[2]);
      if (kind === 'compare') return match[3] ? { page: 'missing' } : { page: kind, id, people: params };
      return {
        page: ['answers', 'orbit'].includes(kind) ? kind : 'question',
        id,
        branch: match[3] ? decodeURIComponent(match[3]) : undefined,
        gender: ['answers', 'orbit'].includes(kind) ? params.get('gender') : null,
        person: params.get('person'),
        after: params.get('after') === '1',
        via: params.get('via'), from: params.get('from'),
        stage: params.get('stage'),
        legacy: kind === 'q',
      };
    }
    catch { /* Malformed shared URL. */ }
  }
  return { page: 'missing' };
}
export const questionLink = id => '#/w/' + encodeURIComponent(id);
export function plazaLink(filters = {}) {
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value)).toString();
  return '#/plaza' + (query ? '?' + query : '');
}
export function comparisonLink(item, people = {}) {
  const query = new URLSearchParams(people).toString();
  return '#/compare/' + encodeURIComponent(item.id) + (query ? '?' + query : '');
}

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

export function nextReadingLink(item, route, narrator) {
  return readingLink(item, route, narrator) + (narrator ? '&' : '?') + 'after=1';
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
  const actualBranch = branch || (item.readingMode ? item.branches?.[0]?.id : null);
  const path = actualBranch ? root + '/' + encodeURIComponent(actualBranch) : root;
  return item.format === 'answers' ? path + planetQuery(gender, person) : path;
};