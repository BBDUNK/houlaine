// Pure domain logic for aligning two parallel worldlines along a shared time spine.

export function compareJourneys(question, people = new URLSearchParams()) {
  const params = people instanceof URLSearchParams ? people : new URLSearchParams(people);
  const lanes = question.routes.map(route => {
    const outcome = route.stageLabels.at(-1);
    const narrator = route.narrators.find(person => person.id === params.get(route.id)) ??
      [...route.narrators].sort((a, b) =>
        Number(b.scenes.some(scene => scene.stage === outcome)) - Number(a.scenes.some(scene => scene.stage === outcome)) ||
        b.scenes.length - a.scenes.length)[0];
    return { route, narrator, outcome };
  });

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

  return { lanes, stages };
}

// Find an alternative narrator on the same branch who DOES cover a missing stage.
export function alternativeForGap(route, currentNarrator, stageObj, laneOutcome) {
  return route.narrators.find(person => {
    if (person.id === currentNarrator.id) return false;
    if (stageObj.outcome) return person.scenes.some(s => s.stage === laneOutcome);
    return person.scenes.some(s => s.stage === stageObj.key && stageObj.key !== laneOutcome);
  }) ?? null;
}

// Cycle to a fresh pair of narrators for instant "same road, different fate" contrast.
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
