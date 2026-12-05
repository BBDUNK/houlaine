export const pilotId = 'study-domestic-vs-abroad';

const ageRoutePriority = {
  'under-18': ['education','domestic-grad','first-job'],
  '18-24': ['education','domestic-grad','abroad-grad','first-job'],
  '25-plus': ['career-change','city','relationships','later'],
};

export const flightSteps = [
  { id: 'age', label: '年龄段', prompt: '你现在大概多大？', detail: '只用来推荐适合你现在考虑的路口。', options: [
    { id:'under-18', label:'18 岁以下', topics:['school','next-school','education','major','school-love'] },
    { id:'18-24', label:'18–24 岁', topics:['university','education','graduate','first-job','major'] },
    { id:'25-plus', label:'25 岁及以上', topics:['career','work','career-change','city','relationships','later'] },
  ] },
  { id: 'childhood', label: '成长经历', prompt: '你大概在哪里长大？', detail: '选最接近自己的一项，给刘看山戴上帽子。', slot: '帽子', options: [
    { id: 'rural', label: '乡村或小城', gear: '草帽', tone: 'green', topics: ['rural', 'small-town'] },
    { id: 'city-childhood', label: '大城市', gear: '棒球帽', tone: 'blue' },
    { id: 'moving-childhood', label: '在多地长大', gear: '飞行帽', tone: 'purple' },
  ] },
  { id: 'fork', label: '现在', prompt: '你现在站在哪个路口？', detail: '选一件随身行囊，推荐星系会同步更新。', slot: '行囊', options: [
    { id: 'education', label: '选专业或规划升学', gear: '蓝边书包', tone: 'blue', topics: ['education', 'graduate', 'major'] },
    { id: 'domestic-grad', label: '考虑在国内读研', gear: '海蓝书匣', tone: 'blue', topics: ['graduate', 'education'] },
    { id: 'abroad-grad', label: '考虑出国读研', gear: '雾紫旅行包', tone: 'purple', topics: ['graduate', 'education'] },
    { id: 'first-job', label: '找第一份工作', gear: '松绿公文箱', tone: 'green', topics: ['first-job', 'work'] },
    { id: 'career-change', label: '换行业或换工作方式', gear: '紫色工具箱', tone: 'purple', topics: ['career-change', 'work'] },
    { id: 'city', label: '留一线、去新一线还是回家', gear: '琥珀登机箱', tone: 'amber', topics: ['city', 'relocate', 'return-home'] },
    { id: 'relationships', label: '感情、独居或家庭', gear: '珊瑚邮差包', tone: 'coral', topics: ['relationships', 'family', 'housing'] },
    { id: 'later', label: '中年转折或提前 FIRE', gear: '湖绿望远镜', tone: 'green', topics: ['later', 'retirement'] },
  ] },
];

export function selectedGear(selections) {
  return flightSteps.filter(step=>step.slot).map(step => ({ step, option: step.options.find(option => option.id === selections?.[step.id]) }));
}

export function priorityForks(age) { return ageRoutePriority[age] ?? []; }
export function optionsForStep(step, selections) {
  if (step.id !== 'fork') return step.options;
  const order = priorityForks(selections?.age);
  return [...step.options].sort((a,b)=>(order.indexOf(a.id)+1 || 99)-(order.indexOf(b.id)+1 || 99));
}
export function contextMatch(item, selections) {
  const [{ option:origin },{ option:fork }] = selectedGear(selections);
  const age = flightSteps[0].options.find(option=>option.id===selections?.age);
  const topics = [...(item.topics??[]),item.category];
  const hit = option=>Boolean(option && (option.topics??[option.id]).some(t=>topics.includes(t)));
  return { age:hit(age),origin:hit(origin),fork:hit(fork),
    score:Number(hit(fork))*8+Number(hit(origin))*4+Number(hit(age))*3 };
}

export function randomFlightSelections() {
  const pick = list => list[Math.floor(Math.random() * list.length)].id;
  return Object.fromEntries(flightSteps.map(step => [step.id, pick(step.options)]));
}

export function recommendFlights(catalog, selections, skip = []) {
  const ranked = catalog.map(item => {
    const score=contextMatch(item,selections).score;
    const multiBonus = item.format === 'story' && item.branches.length >= 3 ? 2 : 0;
    return { item, score:score + (score ? multiBonus : 0) };
  }).sort((a,b)=>b.score-a.score);
  const related = ranked.filter(result => result.score > 0);
  const suggestions = ['grad-four-paths', 'city-three-tiers', pilotId, 'post-cubicle-three'].map(id =>
    ranked.find(result => result.item.id === id && !result.score));
  return [...new Set([...related, ...suggestions.filter(Boolean), ...ranked])]
    .filter(({ item }) => !skip.includes(item.id)).slice(0, 4);
}

const key = 'back-to-future-flight-v1';

export function loadFlight() {
  const empty = { step: 0, done: false, selections: {}, completed: [], stops: [], trailCursor: null, note: '' };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    const old = saved ? null : JSON.parse(sessionStorage.getItem('back-to-future-journey-v1'));
    const selections = Object.fromEntries(flightSteps.flatMap(step => {
      const stored = saved?.selections?.[step.id] ?? (step.id === 'childhood' ? old?.selections?.childhood : undefined);
      const value = step.id === 'childhood' && stored === 'small-town' ? 'rural' : stored;
      return step.options.some(option => option.id === value) ? [[step.id, value]] : [];
    }));
    const rawStep = Number.isInteger(saved?.step) ? saved.step : 0;
    const step = Math.min(flightSteps.length, Math.max(0, rawStep));
    const completed = Array.isArray(saved?.completed)
      ? [...new Set(saved.completed.filter(id => ['study-domestic', 'study-abroad'].includes(id)))] : [];
    const stops = Array.isArray(saved?.stops) ? saved.stops : [];
    return { step, done: saved?.done === true || step === flightSteps.length, selections, completed, stops, trailCursor: stops.some(stop=>stop?.href===saved?.trailCursor) ? saved.trailCursor : null,
      note: typeof saved?.note === 'string' ? saved.note.slice(0, 160) : '' };
  } catch {
    return empty;
  }
}

export function saveFlight(flight) {
  try { localStorage.setItem(key, JSON.stringify(flight)); }
  catch { /* In-memory navigation also works when storage is unavailable. */ }
}
