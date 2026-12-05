export const pilotId = 'study-domestic-vs-abroad';

export const flightSteps = [
  { id: 'childhood', label: '出发地', prompt: '你从哪里出发？', detail: '选一顶帽子，刘看山会立刻戴上。', slot: '帽子', options: [
    { id: 'rural', label: '乡村或乡镇', gear: '苔绿宽檐草帽', tone: 'green' },
    { id: 'small-town', label: '县城或小城市', gear: '蜜橙毛球针织帽', tone: 'amber' },
    { id: 'city-childhood', label: '大城市', gear: '钴蓝反戴棒球帽', tone: 'blue' },
    { id: 'moving-childhood', label: '在不同地方长大', gear: '雾紫护目飞行帽', tone: 'purple' },
    { id: 'campus-grad', label: '大学校园出发', gear: '深蓝流苏学士帽', tone: 'blue', topics: ['education', 'graduate'] },
    { id: 'star-explorer', label: '跨界自由出发', gear: '银蓝宇航探索盔', tone: 'purple', topics: ['career-change', 'later'] },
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
  { id: 'accessory', label: '配饰', prompt: '想给刘看山戴上哪件配饰？', detail: '眼镜、围巾、领带或指南针，登舰与着陆星球全程可见。', slot: '配饰', options: [
    { id: 'glasses', label: '细看每幕细节', gear: '黑框圆眼镜', tone: 'blue' },
    { id: 'shades', label: '冷静跳出旁观', gear: '酷黑护目墨镜', tone: 'purple' },
    { id: 'scarf', label: '温暖长途陪伴', gear: '暖红条纹围巾', tone: 'coral' },
    { id: 'tie', label: '职场干练出征', gear: '知乎蓝领带', tone: 'blue' },
    { id: 'bowtie', label: '沉稳思辨格调', gear: '松绿小领结', tone: 'green' },
    { id: 'compass', label: '多轨岔口寻路', gear: '琥珀指南针挂坠', tone: 'amber' },
  ] },
  { id: 'persona', label: '风格', prompt: '希望刘看山怎样陪你看「后来呢」？', detail: '不仅改变航行光环色，也会改变刘看山的伴读提示语。', slot: '风格', options: [
    { id: 'sharp', label: '犀利拆解派', gear: '知乎蓝星环 · 直指代价', tone: 'blue', note: '别只看上岸那天的高光，多翻翻第 2 幕大家最想放弃的瞬间。' },
    { id: 'gentle', label: '温柔共情派', gear: '松绿星环 · 慢慢对照', tone: 'green', note: '站在岔路口发慌很正常，借过来人的星球喘口气，你的节奏同样算数。' },
    { id: 'data', label: '冷静账本派', gear: '雾紫星环 · 算清退路', tone: 'purple', note: '把时间跨度、现金流和可逆性并排摊开，最坏情况能兜底的路才走得稳。' },
    { id: 'witty', label: '轻松吐槽派', gear: '暖橙星环 · 人间清醒', tone: 'amber', note: '没有哪颗星球是纯爽文——大厂有大厂的卷，县城有县城的烦，挑个你能忍的就行。' },
  ] },
];

export function selectedGear(selections) {
  return flightSteps.map(step => ({ step, option: step.options.find(option => option.id === selections?.[step.id]) }));
}

export function personaOption(selections) {
  const step = flightSteps.find(s => s.id === 'persona');
  return step.options.find(o => o.id === selections?.persona) ?? step.options[0];
}

export function randomFlightSelections() {
  const pick = list => list[Math.floor(Math.random() * list.length)].id;
  return Object.fromEntries(flightSteps.map(step => [step.id, pick(step.options)]));
}

export function recommendFlights(catalog, selections) {
  const [{ option: origin }, { option: fork }] = selectedGear(selections);
  const ranked = catalog.map(item => {
    const originTopics = origin?.topics ?? (origin ? [origin.id] : []);
    const fromOrigin = Boolean(originTopics.length && originTopics.some(topic => item.topics.includes(topic)));
    const fromFork = Boolean(fork && fork.topics.some(topic => item.topics.includes(topic)));
    const multiBonus = item.format === 'story' && item.branches.length >= 3 ? 2 : 0;
    const score = Number(fromFork) * 8 + Number(fromOrigin) * 4 + (fromFork || fromOrigin ? multiBonus : 0);
    return { item, score, reason: fromFork ? fork.label : fromOrigin ? origin.label : '' };
  }).sort((a, b) => b.score - a.score);
  const related = ranked.filter(result => result.score > 0);
  const suggestions = ['grad-four-paths', 'city-three-tiers', pilotId, 'post-cubicle-three'].map(id =>
    ranked.find(result => result.item.id === id && !result.score));
  return [...related, ...suggestions.filter(Boolean)].slice(0, 4);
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
    const rawStep = Number.isInteger(saved?.step) ? saved.step : 0;
    const step = Math.min(flightSteps.length, Math.max(0, rawStep));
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
