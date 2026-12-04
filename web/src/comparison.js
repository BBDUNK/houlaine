export function compareJourneys(question, people) {
  const lanes = question.routes.map(route => {
    const outcome = route.stageLabels.at(-1);
    const narrator = route.narrators.find(person => person.id === people.get(route.id)) ??
      [...route.narrators].sort((a, b) =>
        Number(b.scenes.some(scene => scene.stage === outcome)) - Number(a.scenes.some(scene => scene.stage === outcome)) ||
        b.scenes.length - a.scenes.length)[0];
    return { route, narrator, outcome };
  });
  const milestones = [...new Set(lanes.flatMap(({ route }) => route.stageLabels.slice(0, -1)))];
  const stages = milestones.map(stage => ({
    label: stage === '后来' ? '接下来的经历' : stage,
    outcome: false,
    scenes: lanes.map(({ narrator, outcome }) => stage === outcome ? undefined : narrator.scenes.find(scene => scene.stage === stage)),
  }));
  stages.push({
    label: '后来怎样',
    outcome: true,
    scenes: lanes.map(({ narrator, outcome }) => narrator.scenes.find(scene => scene.stage === outcome)),
  });
  return { lanes, stages };
}
