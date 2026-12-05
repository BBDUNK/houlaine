// 7 Life-Stage Zones ("七大人生星区") & Unified Multi-Thread Discovery Helpers

export const LIFE_STAGES = [
  { id: 'all', label: '全部星区' },
  { id: 'childhood', label: '童年与成长' },
  { id: 'school', label: '中学与升学' },
  { id: 'university', label: '大学与深造' },
  { id: 'career', label: '职场与转型' },
  { id: 'city', label: '城市与居住' },
  { id: 'relationships', label: '感情与家庭' },
  { id: 'later', label: '中年与退休' }
];

export const THREAD_FILTERS = [
  { id: 'all', label: '全部线程' },
  { id: 'multi', label: '三线 / 四线多轨' },
  { id: 'dual', label: '经典双线' }
];

const WORLDLINE_STAGE = {
  'childhood-three-roots': 'childhood',
  'high-school-love': 'school',
  'grad-four-paths': 'university',
  'study-domestic-vs-abroad': 'university',
  'work-vs-postgrad-retry': 'university',
  'college-major': 'university',
  'bigtech-vs-civil-service': 'career',
  'pivot-vs-stay-deep': 'career',
  'post-cubicle-three': 'career',
  'city-three-tiers': 'city',
  'city-choice': 'city',
  'roommate-friends': 'city',
  'thirty-relationship-three': 'relationships'
};

// Also allow secondary stage matches (e.g. post-cubicle-three covers FIRE -> later, pivot -> later)
const WORLDLINE_EXTRA_STAGES = {
  'post-cubicle-three': ['later'],
  'pivot-vs-stay-deep': ['later'],
  'high-school-love': ['relationships'],
  'grad-four-paths': ['career']
};

export function stagesForWorldline(q) {
  const primary = WORLDLINE_STAGE[q.id] ?? 'university';
  return [primary, ...(WORLDLINE_EXTRA_STAGES[q.id] ?? [])];
}

export function stageForWorldline(q) {
  return WORLDLINE_STAGE[q.id] ?? 'university';
}

export function stageForCollection(col) {
  return col.category ?? 'career';
}

export function threadCountOf(item) {
  return (item.routes ?? item.branches ?? []).length;
}

export function searchableText(item) {
  const routes = item.routes ?? item.branches ?? [];
  return [
    item.title,
    item.premise,
    item.tag,
    ...routes.map(r => r.name),
    ...routes.flatMap(r => (r.narrators ?? []).map(n => n.author + ' ' + (n.badge ?? ''))),
    ...routes.flatMap(r => (r.answers ?? []).map(a => a.title + ' ' + a.author + ' ' + a.summary))
  ].filter(Boolean).join(' ').toLowerCase();
}

export function filterItems(items, { stage = 'all', query = '', threads = 'all' }, stageResolver) {
  const q = query.trim().toLowerCase();
  const terms = q ? q.split(/\s+/).filter(Boolean) : [];
  return items.filter(item => {
    if (stage && stage !== 'all') {
      const resolved = stageResolver(item);
      const list = Array.isArray(resolved) ? resolved : [resolved];
      if (!list.includes(stage)) return false;
    }
    if (threads === 'multi' && threadCountOf(item) < 3) return false;
    if (threads === 'dual' && threadCountOf(item) !== 2) return false;
    if (terms.length) {
      const hay = searchableText(item);
      if (!terms.every(t => hay.includes(t))) return false;
    }
    return true;
  });
}

export function stageCounts(worldlines, collections) {
  const counts = {};
  for (const s of LIFE_STAGES) {
    if (s.id === 'all') {
      counts.all = worldlines.length + collections.length;
    } else {
      const wl = worldlines.filter(w => stagesForWorldline(w).includes(s.id)).length;
      const ac = collections.filter(c => stageForCollection(c) === s.id).length;
      counts[s.id] = wl + ac;
    }
  }
  return counts;
}
