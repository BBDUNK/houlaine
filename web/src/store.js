export function atChoice(questionId) {
  return { questionId, routeId: null, narratorIndex: 0, sceneIndex: 0 };
}

export function reading(question, state) {
  const route = question.routes.find(item => item.id === state.routeId);
  const narrator = route?.narrators[state.narratorIndex];
  return { route, narrator, scene: narrator?.scenes[state.sceneIndex] };
}

export function forReading(worldline) {
  return { ...worldline, routes: worldline.branches };
}

export function advance(question, state, action, value) {
  if (question.id !== state.questionId || action === 'choose-again') return atChoice(question.id);
  if (action === 'choose') {
    const route = question.routes.find(item => item.id === value);
    return route?.narrators.length ? { ...atChoice(question.id), routeId: value } : state;
  }
  const { route, narrator, scene } = reading(question, state);
  if (!scene) return state;
  const atEnd = state.sceneIndex === narrator.scenes.length - 1;
  if (action === 'next' && !atEnd) return { ...state, sceneIndex: state.sceneIndex + 1 };
  if (action === 'previous' && state.sceneIndex > 0) return { ...state, sceneIndex: state.sceneIndex - 1 };
  if (action === 'jump') {
    const sceneIndex = Number(value);
    if (Number.isInteger(sceneIndex) && narrator.scenes[sceneIndex]) return { ...state, sceneIndex };
  }
  if (action === 'cross') {
    const destination = question.routes.find(item => item.id === value);
    if (destination?.id !== route.id && destination?.narrators.length) {
      const match = destination.narrators[0].scenes.findIndex(item => item.stage === scene.stage);
      return { ...atChoice(question.id), routeId: destination.id, sceneIndex: Math.max(0, match) };
    }
  }
  if (action === 'select-narrator') {
    const narratorIndex = Number(value);
    if (Number.isInteger(narratorIndex) && narratorIndex !== state.narratorIndex && route.narrators[narratorIndex]) {
      const match = route.narrators[narratorIndex].scenes.findIndex(item => item.stage === scene.stage);
      return { ...state, narratorIndex, sceneIndex: Math.max(0, match) };
    }
  }
  if (action === 'same-route' && state.narratorIndex + 1 < route.narrators.length) {
    const narratorIndex = state.narratorIndex + 1;
    const match = route.narrators[narratorIndex].scenes.findIndex(item => item.stage === scene.stage);
    return { ...state, narratorIndex, sceneIndex: Math.max(0, match) };
  }
  if (action === 'next-story' && atEnd && state.narratorIndex + 1 < route.narrators.length) {
    return { ...state, narratorIndex: state.narratorIndex + 1, sceneIndex: 0 };
  }
  if (action === 'previous-narrator' && state.narratorIndex > 0) {
    const narratorIndex = state.narratorIndex - 1;
    const match = route.narrators[narratorIndex].scenes.findIndex(item => item.stage === scene.stage);
    return { ...state, narratorIndex, sceneIndex: Math.max(0, match) };
  }
  return state;
}
