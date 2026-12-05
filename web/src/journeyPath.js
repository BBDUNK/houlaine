// The cursor and the explored trail are different. Rewinding moves the cursor;
// a new selection from there replaces the previous future.
export function visitTrail(flight, node, fork = false) {
  const before = flight.stops;
  const cursor = before.findIndex(stop => stop.href === flight.trailCursor);
  const found = before.findIndex(stop => stop.href === node.href);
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
    if(!flight.stops.some(stop=>stop.href===ancestor.href))visitTrail(flight,ancestor);
  }
  return visitTrail(flight,nodes.at(-1),fork);
}
