export function atChoice(questionId) {
  return { questionId, routeId: null, narratorIndex: 0, sceneIndex: 0 };
}

export function reading(question, state) {
  const route = question.routes.find(item => item.id === state.routeId);
  const narrator = route?.narrators[state.narratorIndex];
  return { route, narrator, scene: narrator?.scenes[state.sceneIndex] };
}

export function advance(question, state, action, routeId) {
  if (question.id !== state.questionId || action === 'choose-again') return atChoice(question.id);
  if (action === 'choose') {
    const route = question.routes.find(item => item.id === routeId);
    return route?.narrators.length ? { ...atChoice(question.id), routeId } : state;
  }
  const { route, narrator, scene } = reading(question, state);
  if (!scene) return state;
  const atEnd = state.sceneIndex === narrator.scenes.length - 1;
  if (action === 'next' && !atEnd) return { ...state, sceneIndex: state.sceneIndex + 1 };
  if (action === 'previous' && state.sceneIndex > 0) return { ...state, sceneIndex: state.sceneIndex - 1 };
  if (action === 'same-route' && atEnd && state.narratorIndex + 1 < route.narrators.length) {
    return { ...state, narratorIndex: state.narratorIndex + 1, sceneIndex: 0 };
  }
  return state;
}
