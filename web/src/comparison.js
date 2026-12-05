// N-thread (2, 3, 4+ track) journey alignment & gap helper

export function resolveActiveRouteIds(question, people) {
  const raw = people?.get?.('_lanes');
  const allIds = question.routes.map(route => route.id);
  if (!raw) return allIds;
  const requested = new Set(raw.split(','));
  const picked = allIds.filter(id => requested.has(id));
  return picked.length >= 2 ? picked : allIds;
}

export function compareJourneys(question, people) {
  const activeIds = new Set(resolveActiveRouteIds(question, people));
  const allLanes = question.routes.map((route, routeIndex) => {
    const outcome = route.stageLabels.at(-1);
    const narrator = route.narrators.find(person => person.id === people?.get?.(route.id)) ??
      [...route.narrators].sort((a, b) =>
        Number(b.scenes.some(scene => scene.stage === outcome)) - Number(a.scenes.some(scene => scene.stage === outcome)) ||
        b.scenes.length - a.scenes.length)[0];
    return { route, narrator, outcome, routeIndex, active: activeIds.has(route.id) };
  });
  const lanes = allLanes.filter(lane => lane.active);
  const milestones = [...new Set(lanes.flatMap(({ route }) => route.stageLabels.slice(0, -1)))];
  const stages = milestones.map(stage => ({
    key: stage,
    label: stage === '后来' ? '接下来的经历' : stage,
    outcome: false,
    scenes: lanes.map(({ narrator, outcome }) => stage === outcome ? undefined : narrator.scenes.find(scene => scene.stage === stage)),
  }));
  stages.push({
    key: 'outcome',
    label: '后来怎样',
    outcome: true,
    scenes: lanes.map(({ narrator, outcome }) => narrator.scenes.find(scene => scene.stage === outcome)),
  });
  return { lanes, allLanes, stages };
}

export function alternativeForGap(route, currentNarrator, stageObj, laneOutcome) {
  return route.narrators.find(person => {
    if (person.id === currentNarrator.id) return false;
    if (stageObj.outcome) return person.scenes.some(scene => scene.stage === laneOutcome);
    return person.scenes.some(scene => scene.stage === stageObj.key && stageObj.key !== laneOutcome);
  }) ?? null;
}
