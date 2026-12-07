import { parseHash } from './router.js';

function identity(node) {
  if (!node?.id || !node.kind) return node?.href;
  const route = parseHash(node.href);
  const topic = route.page === 'network' ? 'network:' + route.id : node.id;
  return node.kind + ':' + topic;
}

export function restoreTrail(savedStops, savedCursor) {
  const stops = [];
  const positions = new Map();
  for (const node of savedStops) {
    if (!node || typeof node.href !== 'string') continue;
    const key = identity(node);
    const position = positions.get(key);
    if (position === undefined) {
      positions.set(key,stops.length);
      stops.push(node);
    } else if (stops[position].href !== savedCursor) {
      stops[position] = node;
    }
  }
  return {stops,trailCursor:stops.some(node=>node.href===savedCursor) ? savedCursor : null};
}

// The cursor and the explored trail are different. Rewinding moves the cursor;
// a new selection from there replaces the previous future.
export function visitTrail(flight, node, fork = false) {
  const before = flight.stops;
  const cursor = before.findIndex(stop => stop.href === flight.trailCursor);
  const key = identity(node);
  const found = before.findIndex(stop => identity(stop) === key);
  if (found >= 0) {
    const cut = fork && cursor >= -1 && found >= cursor && cursor < before.length - 1;
    const next = cut ? before.slice(0, found <= cursor ? found + 1 : cursor + 1) : [...before];
    if (cut && found > cursor) next.push({ ...before[found], ...node });
    else next[found] = { ...before[found], ...node };
    flight.stops = next;
  } else {
    flight.stops = [...before.slice(0,cursor + 1),node];
  }
  flight.trailCursor = node.href;
  return flight.stops.find(stop=>stop.href===node.href);
}
export function resetTrail(flight) {
  flight.stops = [];
  flight.trailCursor = null;
}
export function registerPath(flight, nodes, fork = false) {
  if (!nodes.length) return null;
  for(const ancestor of nodes.slice(0,-1)){
    if(!flight.stops.some(stop=>identity(stop)===identity(ancestor)))visitTrail(flight,ancestor);
  }
  return visitTrail(flight,nodes.at(-1),fork);
}
