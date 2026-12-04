export const pilotId = 'study-domestic-vs-abroad';

export const flightSteps = [
  { id: 'childhood', label: '出发地', prompt: '你从哪里出发？', detail: '选一顶帽子，刘看山会立刻戴上。', slot: '帽子', options: [
    { id: 'rural', label: '乡村或乡镇', gear: '苔绿宽檐帽', tone: 'green' },
    { id: 'small-town', label: '县城或小城市', gear: '蜜橙针织帽', tone: 'amber' },
    { id: 'city-childhood', label: '大城市', gear: '钴蓝棒球帽', tone: 'blue' },
    { id: 'moving-childhood', label: '在不同地方长大', gear: '雾紫飞行帽', tone: 'purple' },
  ] },
  { id: 'fork', label: '现在', prompt: '你现在站在哪个路口？', detail: '选一件装备，星图也会更新。', slot: '行囊', options: [
    { id: 'education', label: '选专业或规划升学', gear: '蓝边书包', tone: 'blue', topics: ['education', 'graduate', 'major'] },
    { id: 'domestic-grad', label: '考虑在国内读研', gear: '海蓝书匣', tone: 'blue', topics: ['graduate', 'education'], route: 'study-domestic' },
    { id: 'abroad-grad', label: '考虑出国读研', gear: '雾紫旅行包', tone: 'purple', topics: ['graduate', 'education'], route: 'study-abroad' },
    { id: 'first-job', label: '找第一份工作', gear: '松绿公文箱', tone: 'green', topics: ['first-job', 'work'] },
    { id: 'career-change', label: '换行业或换工作方式', gear: '紫色工具箱', tone: 'purple', topics: ['career-change', 'work'] },
    { id: 'city', label: '留在外地，还是回家', gear: '琥珀登机箱', tone: 'amber', topics: ['city', 'relocate', 'return-home'] },
    { id: 'relationships', label: '感情、独居或家庭', gear: '珊瑚邮差包', tone: 'coral', topics: ['relationships', 'family', 'housing'] },
    { id: 'later', label: '中年转折或退休生活', gear: '湖绿望远镜', tone: 'green', topics: ['later', 'retirement'] },
  ] },
  { id: 'intent', label: '航向', prompt: '你想先看看什么？', detail: '给这次旅行挑一件导航工具。', slot: '导航', options: [
    { id: 'similar', label: '选了同一路的人，后来怎样', gear: '湖蓝罗盘围巾', tone: 'blue' },
    { id: 'alternate', label: '当初换个选法，会遇见什么', gear: '紫色星形领结', tone: 'purple' },
  ] },
];

export function selectedGear(selections) {
  return flightSteps.map(step => ({ step, option: step.options.find(option => option.id === selections[step.id]) }));
}

export function recommendFlights(catalog, selections) {
  const [{ option: origin }, { option: fork }] = selectedGear(selections);
  const intent = selections.intent;
  const ranked = catalog.map(item => {
    const fromOrigin = Boolean(origin && item.topics.includes(origin.id));
    const fromFork = Boolean(fork && fork.topics.some(topic => item.topics.includes(topic)));
    const similarBranch = item.branches.find(branch => branch.id === fork?.route) ??
      item.branches.find(branch => branch.topics?.some(topic => topic === origin?.id || fork?.topics.includes(topic)));
    const branch = intent === 'alternate' && similarBranch
      ? item.branches.find(other => other.id !== similarBranch.id)
      : similarBranch ?? item.branches[0];
    const score = Number(fromFork) * 8 + Number(fromOrigin) * 4 + Number(Boolean(fork?.route && similarBranch?.id === fork.route));
    return { item, branch, score, reason: fromFork ? fork.label : fromOrigin ? origin.label : '' };
  }).sort((a, b) => b.score - a.score);
  const related = ranked.filter(result => result.score > 0);
  const suggestions = [pilotId, 'city-choice', 'pivot-vs-stay-deep'].map(id =>
    ranked.find(result => result.item.id === id && !result.score));
  return [...related, ...suggestions.filter(Boolean)].slice(0, 3);
}

const key = 'back-to-future-flight-v1';

export function loadFlight() {
  const empty = { step: 0, done: false, selections: {}, completed: [], lastReading: null, note: '' };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    const old = saved ? null : JSON.parse(sessionStorage.getItem('back-to-future-journey-v1'));
    const selections = Object.fromEntries(flightSteps.flatMap(step => {
      const value = saved?.selections?.[step.id] ?? (step.id === 'childhood' ? old?.selections?.childhood : undefined);
      return step.options.some(option => option.id === value) ? [[step.id, value]] : [];
    }));
    const step = Number.isInteger(saved?.step) ? Math.min(flightSteps.length, Math.max(0, saved.step)) : 0;
    const completed = Array.isArray(saved?.completed)
      ? [...new Set(saved.completed.filter(id => ['study-domestic', 'study-abroad'].includes(id)))] : [];
    return { step, done: saved?.done === true || step === flightSteps.length, selections, completed, lastReading: saved?.lastReading ?? null,
      note: typeof saved?.note === 'string' ? saved.note.slice(0, 160) : '' };
  } catch {
    return empty;
  }
}

export function saveFlight(flight) {
  try { localStorage.setItem(key, JSON.stringify(flight)); }
  catch { /* In-memory navigation also works when storage is unavailable. */ }
}
