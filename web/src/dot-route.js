import { networkContext } from './network.js';

export const firstGalaxy = 'shenzhen';
export const sourceUrl = (url) => {
  try {
    const parsed = new URL(url);
    if (parsed.origin !== 'https://www.zhihu.com' ||
      !/^\/question\/\d+\/answer\/\d+\/?$/.test(parsed.pathname) ||
      parsed.username || parsed.password) return '';
    return parsed.origin + parsed.pathname.replace(/\/$/, '');
  } catch { return ''; }
};

export const getGalaxy = (id, person) => networkContext({ id, person });
export const vote = (person, snapshot = {}) => {
  const val = snapshot[sourceUrl(person.source)];
  return Number.isSafeInteger(val) && val >= 0 ? val : null;
};
export function sortPeople(people, snapshot = {}) {
  return [...people].sort((a, b) => (vote(b, snapshot) ?? -1) - (vote(a, snapshot) ?? -1));
}

export function starting(galaxy = firstGalaxy, person = null, showNext = false) {
  const context = getGalaxy(galaxy, person);
  return { stops: [{ galaxy: context ? galaxy : firstGalaxy, person: context?.person?.id ?? null, showNext: !!context?.person && showNext }], active: !!context?.person || galaxy !== firstGalaxy };
}
export function normalize(value) {
  if (!Array.isArray(value?.stops) || !value.stops.length || value.stops.length > 20) return starting();
  const initial = value.stops[0];
  if (!initial || !getGalaxy(initial.galaxy)) return starting();
  let state = starting(initial.galaxy);
  if (initial.person && getGalaxy(initial.galaxy, initial.person)) {
    state = transition(state, 'pick', initial.person);
    if (initial.showNext) state = transition(state, 'reveal');
  }
  for (const item of value.stops.slice(1)) {
    if (!item) break;
    const onward = transition(state, 'advance', item.galaxy);
    if (onward === state) break;
    state = onward;
    if (item.person && getGalaxy(item.galaxy, item.person)) {
      state = transition(state, 'pick', item.person);
      if (item.showNext) state = transition(state, 'reveal');
    }
  }
  return { ...state, active: Boolean(state.active || value.active) };
}
export function fromHash(hash) {
  const route = /^#\/network\/([a-z-]+)(?:\/([a-z-]+)(\/next)?)?$/.exec(hash);
  if (!route || !getGalaxy(route[1], route[2])) return null;
  return { ...starting(route[1], route[2], !!route[3]), active: true };
}
const stateAt = (state) => state.stops.at(-1);
export function current(state) {
  const stop = stateAt(state);
  return { stop, context: getGalaxy(stop.galaxy, stop.person) };
}
export function toHash(state) {
  const stop = stateAt(state);
  if (!state.active) return '#/dot';
  return '#/network/' + stop.galaxy + (stop.person ? '/' + stop.person : '') + (stop.showNext ? '/next' : '');
}
export function transition(state, action, target) {
  const { stop, context } = current(state);
  const keep = state.stops.slice(0, -1);
  const set = (replacement) => ({ active: true, stops: [...keep, replacement] });
  switch (action) {
    case 'enter': return { ...state, active: true };
    case 'pick':
      if (!getGalaxy(stop.galaxy, target)?.person) return state;
      return set({ ...stop, person: stop.person === target ? null : target, showNext: false });
    case 'reveal':
      return context.person ? set({ ...stop, showNext: true }) : state;
    case 'resume-answer':
      return stop.showNext && context.person ? set({ ...stop, showNext:false }) : state;
    case 'previous-galaxy': {
      const trail = state.stops.length > 1 ? state.stops.slice(0,-1) : state.stops;
      return { active:true,stops:[...trail.slice(0,-1),{...trail.at(-1),person:null,showNext:false}] };
    }
    case 'alternate':
      return set({ ...stop, person: null, showNext: false });
    case 'advance':
      if (!stop.showNext || !context.following.some(g => g.id === target) ||
          state.stops.some(s => s.galaxy === target)) return state;
      return { active: true, stops: [...state.stops, { galaxy: target, person: null, showNext: false }] };
    case 'back': {
      const pos = Number(target);
      if (!Number.isInteger(pos) || pos < 0 || pos >= state.stops.length - 1) return state;
      return { active: true, stops: state.stops.slice(0, pos + 1) };
    }
    default: return state;
  }
}

export const bridgeCopy = {
  rex: '孩子已在深圳上学，住处却没定。可以看看其他家庭怎样安排住房或上学。',
  xiafeng: '房子买在惠阳，工作还在深圳。接着看两地生活的人，怎么安排每天的往返。',
};
