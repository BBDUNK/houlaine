import { restoreTrail } from './journeyPath.js';

export const pilotId = 'study-domestic-vs-abroad';

const byAge = {
  'under-18': ['education','school-life','relationships'],
  '18-24': ['education','domestic-grad','abroad-grad','first-job','city','relationships'],
  '25-plus': ['career-change','city','relationships','later'],
};
const byOrigin = {
  rural: {
    'under-18': ['school-life','education','relationships'],
    '18-24': ['city','first-job','domestic-grad','education','relationships'],
    '25-plus': ['city','career-change','family-care','later'],
  },
  'city-childhood': {
    'under-18': ['education','school-life'],
    '18-24': ['first-job','domestic-grad','abroad-grad','education','relationships'],
    '25-plus': ['career-change','relationships','later','city'],
  },
  'moving-childhood': {
    'under-18': ['school-life','education','new-environment'],
    '18-24': ['city','abroad-grad','first-job','education','new-environment'],
    '25-plus': ['city','career-change','new-environment','relationships','later'],
  },
};
const cityLabels = {
  rural: '留在大城市，还是回家发展',
  'city-childhood': '继续留在熟悉的城市，还是换座城市',
  'moving-childhood': '常年搬家，想选座城市定下来',
};
const earlyAdultOnly = new Set(['grad-four-paths','study-domestic-vs-abroad','work-vs-postgrad-retry','college-major']);
export function isAgeAppropriate(item, age) {
  const terms = [...(item.topics??[]), item.category];
  if (age === '25-plus') return !earlyAdultOnly.has(item.id) && !['school','university'].includes(item.category)
    && !(terms.includes('first-job') && !terms.some(t=>['career-change','later','city'].includes(t)));
  if (age === 'under-18') return !earlyAdultOnly.has(item.id) && !['career','later','city','university'].includes(item.category);
  return true;
}

export const flightSteps = [
  { id: 'age', label: '年龄段', prompt: '你现在大概多大？', detail: '只用来推荐适合你现在考虑的路口。', options: [
    { id:'under-18', label:'18 岁以下', topics:['school','next-school','education','major','school-love'] },
    { id:'18-24', label:'18–24 岁', topics:['university','education','graduate','first-job','major'] },
    { id:'25-plus', label:'25 岁及以上', topics:['career','work','career-change','city','relationships','later'] },
  ] },
  { id: 'childhood', label: '成长经历', prompt: '你大概在哪里长大？', detail: '选最接近自己的一项，给刘看山戴上帽子。', slot: '帽子', options: [
    { id: 'rural', label: '乡村或小城', gear: '草帽', tone: 'green', topics: ['rural', 'small-town', 'return-home'] },
    { id: 'city-childhood', label: '大城市', gear: '棒球帽', tone: 'blue', topics: ['city-childhood','city','housing'] },
    { id: 'moving-childhood', label: '在多地长大', gear: '飞行帽', tone: 'purple', topics: ['moving-childhood','relocate'] },
  ] },
  { id: 'fork', label: '现在', prompt: '你现在站在哪个路口？', detail: '选一件随身行囊，推荐星系会同步更新。', slot: '行囊', options: [
    { id: 'education', label: '选专业或规划升学', gear: '蓝边书包', tone: 'blue', topics: ['education', 'graduate', 'major'] },
    { id: 'domestic-grad', label: '考虑在国内读研', gear: '海蓝书匣', tone: 'blue', topics: ['graduate', 'education'] },
    { id: 'abroad-grad', label: '考虑出国读研', gear: '雾紫旅行包', tone: 'purple', topics: ['graduate', 'education'] },
    { id: 'school-life', label: '走读、住校，或适应新学校', gear: '青色书包', tone: 'green', topics: ['school','day-school','boarding','next-school'] },
    { id: 'new-environment', label: '到了陌生地方，想重新建立生活', gear: '轻便旅行包', tone: 'blue', topics: ['moving-childhood','relocate','city','housing'] },
    { id: 'first-job', label: '找第一份工作', gear: '松绿公文箱', tone: 'green', topics: ['first-job', 'work'] },
    { id: 'career-change', label: '换行业或换工作方式', gear: '紫色工具箱', tone: 'purple', topics: ['career-change', 'work'] },
    { id: 'city', label: '留一线、去新一线还是回家', gear: '琥珀登机箱', tone: 'amber', topics: ['city', 'relocate', 'return-home'] },
    { id: 'relationships', label: '感情、独居或家庭', gear: '珊瑚邮差包', tone: 'coral', topics: ['relationships', 'family', 'housing'] },
    { id: 'family-care', label: '想离家人近一些，兼顾工作与照护', gear: '青色邮差包', tone: 'green', topics: ['family','return-home','relationships','later'] },
    { id: 'later', label: '重排生活重心或提前退休', gear: '湖绿望远镜', tone: 'green', topics: ['later', 'retirement'] },
  ] },
];

export function selectedGear(selections) {
  return flightSteps.filter(step=>step.slot).map(step => ({ step, option: step.options.find(option => option.id === selections?.[step.id]) }));
}

export function priorityForks(age, origin) {
  return byOrigin[origin]?.[age] ?? byAge[age] ?? [];
}
export function optionsForStep(step, selections) {
  if (step.id !== 'fork') return step.options;
  const {age,childhood}=selections ?? {};
  const order = priorityForks(age,childhood);
  return (order.length ? order.map(id=>step.options.find(option=>option.id===id)) : step.options).map(option=>{
    if(option.id==='city' && cityLabels[childhood])return {...option,label:cityLabels[childhood]};
    if(option.id==='relationships' && age==='under-18')return {...option,label:'在学校里，怎么处理友谊或喜欢一个人',topics:['school-love','school','relationships']};
    if(option.id==='new-environment' && age==='under-18')return {...option,label:'搬家或转学后，想适应新环境',topics:['school','childhood','moving-childhood','next-school']};
    return option;
  });
}
export function chooseFlightOption(selections, step, value) {
  if(!optionsForStep(step,selections).some(option=>option.id===value))return false;
  selections[step.id]=value;
  if(step.id!=='fork' && selections.fork && !optionsForStep(flightSteps[2],selections).some(option=>option.id===selections.fork))delete selections.fork;
  return true;
}
export function contextMatch(item, selections) {
  const [{ option:origin }] = selectedGear(selections);
  const fork=optionsForStep(flightSteps[2],selections).find(option=>option.id===selections?.fork);
  const age = flightSteps[0].options.find(option=>option.id===selections?.age);
  const topics = [...(item.topics??[]),item.category];
  const hit = option=>Boolean(option && (option.topics??[option.id]).some(t=>topics.includes(t)));
  return { age:hit(age),origin:hit(origin),fork:hit(fork),
    score:Number(hit(fork))*8+Number(hit(origin))*4+Number(hit(age))*3 };
}

export function randomFlightSelections() {
  const pick = list => list[Math.floor(Math.random() * list.length)].id;
  const selections={};
  for(const step of flightSteps)selections[step.id]=pick(optionsForStep(step,selections));
  return selections;
}

const graduationChoices = new Set([
  'grad-four-paths', 'study-domestic-vs-abroad', 'work-vs-postgrad-retry', 'graduate-or-work',
]);

function recommendationGroup(item) {
  if (graduationChoices.has(item.id)) return 'undergraduate-next';
  return (item.topics ?? []).find(topic => [
    'major', 'first-job', 'career-change', 'housing', 'relocate', 'return-home',
    'boarding', 'school-love', 'vocational', 'family', 'retirement',
  ].includes(topic)) ?? item.category ?? item.id;
}

export function recommendFlights(catalog, selections, skip = []) {
  const ranked = catalog.filter(item=>!item.isHot && isAgeAppropriate(item,selections?.age)).map(item => {
    const score=contextMatch(item,selections).score;
    const multiBonus = item.format === 'story' && item.branches.length >= 3 ? 2 : 0;
    const selectedGraduate = ['domestic-grad', 'abroad-grad'].includes(selections?.fork) && item.id === pilotId;
    return { item, score:score + (score ? multiBonus : 0) + (selectedGraduate ? 3 : 0) };
  }).sort((a,b)=>b.score-a.score);
  const related = ranked.filter(result => result.score > 0);
  const suggestions = ['grad-four-paths', 'city-three-tiers', 'post-cubicle-three', 'high-school-love'].map(id =>
    ranked.find(result => result.item.id === id && !result.score));
  const skipped = new Set(skip);
  const groups = new Set();
  const rankedChoices = [...related, ...suggestions.filter(Boolean), ...ranked].filter(({ item }) => {
    const group = recommendationGroup(item);
    if (skipped.has(item.id) || groups.has(group)) return false;
    groups.add(group);
    return true;
  });
  if (selections?.age !== '18-24') return rankedChoices.slice(0, 4);
  const study = rankedChoices.filter(({ item }) => item.category === 'university').slice(0, 2);
  const outsideSchool = rankedChoices.filter(({ item }) => !['university', 'school'].includes(item.category));
  const next = new Set([...study, ...outsideSchool].sort((a,b) => b.score - a.score));
  return [...new Set([...next, ...rankedChoices])].slice(0, 4);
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
    if(selections.age && selections.fork && !optionsForStep(flightSteps[2],selections).some(option=>option.id===selections.fork))delete selections.fork;
    const rawStep = Number.isInteger(saved?.step) ? saved.step : 0;
    const step = Math.min(flightSteps.length, Math.max(0, rawStep));
    const completed = Array.isArray(saved?.completed)
      ? [...new Set(saved.completed.filter(id => ['study-domestic', 'study-abroad'].includes(id)))] : [];
    const stops = Array.isArray(saved?.stops) ? saved.stops : [];
    return { step, done: saved?.done === true || step === flightSteps.length, selections, completed,
      ...restoreTrail(stops,saved?.trailCursor),
      note: typeof saved?.note === 'string' ? saved.note.slice(0, 160) : '' };
  } catch {
    return empty;
  }
}

export function saveFlight(flight) {
  try { localStorage.setItem(key, JSON.stringify(flight)); }
  catch { /* In-memory navigation also works when storage is unavailable. */ }
}