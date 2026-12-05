// No preset states in live exploration. A state exists only when the service
// extracted a sufficiently grounded continuation from this exact answer.
export function stateFor(person) {
 const state=person?.journey;
 return state?.evidence && state?.start && state?.choice && state?.end && state?.nextQuestion
  ? {...state,quote:state.evidence,type:'live'} : null;
}
