// Pure domain logic for aligning N parallel worldlines (2, 3, 4+ tracks) along a shared time spine.

export const LANE_TONES = ['a', 'b', 'c', 'd'];

export function laneTone(index) {
  return LANE_TONES[index % LANE_TONES.length];
}

export function defaultVisibleRouteIds(question) {
  const ids = question.routes.map(r => r.id);
  // Show all lanes cleanly (2-col, 3-col panorama, or 2x2 quad matrix for 4 threads!)
  return ids;
}

export function resolveActiveRouteIds(question, params = new URLSearchParams()) {
  const raw = params instanceof URLSearchParams ? params.get('_lanes') : params?._lanes;
  const allIds = question.routes.map(r => r.id);
  if (!raw) return allIds;
  const picked = raw.split(',').filter(id => allIds.includes(id));
  return picked.length >= 1 ? picked : allIds;
}

export function compareJourneys(question, people = new URLSearchParams()) {
  const params = people instanceof URLSearchParams ? people : new URLSearchParams(people);
  const activeIds = new Set(resolveActiveRouteIds(question, params));

  const allLanes = question.routes.map((route, routeIndex) => {
    const outcome = route.stageLabels.at(-1);
    const narrator = route.narrators.find(person => person.id === params.get(route.id)) ??
      [...route.narrators].sort((a, b) =>
        Number(b.scenes.some(scene => scene.stage === outcome)) - Number(a.scenes.some(scene => scene.stage === outcome)) ||
        b.scenes.length - a.scenes.length)[0];
    return { route, narrator, outcome, tone: laneTone(routeIndex), routeIndex, active: activeIds.has(route.id) };
  });

  const lanes = allLanes.filter(l => l.active);
  const milestones = [...new Set(lanes.flatMap(({ route }) => route.stageLabels.slice(0, -1)))];
  const stages = milestones.map(stage => ({
    key: stage,
    label: stage === '后来' ? '接下来的经历' : stage,
    outcome: false,
    scenes: lanes.map(({ narrator, outcome }) =>
      stage === outcome ? undefined : narrator.scenes.find(scene => scene.stage === stage))
  }));

  stages.push({
    key: 'outcome',
    label: '后来怎样',
    outcome: true,
    scenes: lanes.map(({ narrator, outcome }) =>
      narrator.scenes.find(scene => scene.stage === outcome))
  });

  return { lanes, allLanes, stages };
}

// Find an alternative narrator on the same branch who DOES cover a missing stage.
export function alternativeForGap(route, currentNarrator, stageObj, laneOutcome) {
  return route.narrators.find(person => {
    if (person.id === currentNarrator.id) return false;
    if (stageObj.outcome) return person.scenes.some(s => s.stage === laneOutcome);
    return person.scenes.some(s => s.stage === stageObj.key && stageObj.key !== laneOutcome);
  }) ?? null;
}

// Cycle to a fresh combination of narrators across all visible parallel tracks.
export function nextNarratorPair(question, currentParams) {
  const { lanes } = compareJourneys(question, currentParams);
  const next = new URLSearchParams(currentParams);
  next.delete('pick');
  let changed = false;
  for (const { route, narrator } of lanes) {
    if (route.narrators.length > 1) {
      const idx = route.narrators.findIndex(n => n.id === narrator.id);
      const other = route.narrators[(idx + 1) % route.narrators.length];
      next.set(route.id, other.id);
      changed = true;
    }
  }
  return changed ? next : null;
}
