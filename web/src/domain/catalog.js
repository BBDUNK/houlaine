// Clean unified discovery domain — 4 clear life-stage buckets, zero duplicate filters.

export const LIFE_STAGES = [
  { id: 'all', label: '全部' },
  { id: 'study', label: '升学与深造' },
  { id: 'career', label: '职场与体制' },
  { id: 'city', label: '城市与去留' },
  { id: 'life', label: '关系与生活' }
];

const COLLECTION_GROUP = {
  childhood: 'study',
  school: 'study',
  university: 'study',
  career: 'career',
  city: 'city',
  relationships: 'life',
  later: 'career'
};

export function stageForWorldline(q) {
  if (q.category && COLLECTION_GROUP[q.category]) return COLLECTION_GROUP[q.category];
  const text = `${q.tag ?? ''} ${q.title ?? ''}`;
  if (/升学|读研|考研|志愿|专业|毕业/.test(text)) return 'study';
  if (/职场|大厂|考公|体制|转行|裸辞|中年/.test(text)) return 'career';
  if (/城市|深圳|老家|留|回乡|定居/.test(text)) return 'city';
  return 'life';
}

export function stageForCollection(col) {
  return COLLECTION_GROUP[col.category] ?? 'life';
}

export function filterItems(items, { stage = 'all', query = '' }, stageFn) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter(item => {
    if (stage && stage !== 'all' && stageFn(item) !== stage) return false;
    if (!terms.length) return true;
    const branches = item.routes ?? item.branches ?? [];
    const haystack = [
      item.title,
      item.premise,
      item.tag,
      ...branches.flatMap(b => [
        b.name,
        b.actionLabel,
        ...(b.narrators ?? []).flatMap(n => [n.author, n.badge]),
        ...(b.answers ?? []).flatMap(a => [a.author, a.title, a.summary])
      ])
    ].filter(Boolean).join(' ').toLowerCase();
    return terms.every(term => haystack.includes(term));
  });
}
