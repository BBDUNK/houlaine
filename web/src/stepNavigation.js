// Only follow entries created by this site; a shared deep link must not navigate
// back out of the project just because the browser has an older external entry.
const marker = 'zhijingStep';
const flowKey = 'zhijing-step-flow';
const crossKey = 'zhijing-step-cross';
let initialized = false;
let flow = null;
function read(key) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}
function write(key,value) {
  try { sessionStorage.setItem(key,value); } catch {}
}
function erase(key) {
  try { sessionStorage.removeItem(key); } catch {}
}
export function carryStepOnReload(hash) {
  write(crossKey,hash || '#/');
}
export function keepStepMarker(state = {}) {
  const known=history.state?.[marker];
  return known ? {...state,[marker]:known} : state;
}
export function stepStateWithoutMarker(state) {
  const next = {...state};
  delete next[marker];
  return next;
}
export function rememberStep() {
  const hash=location.hash || '#/';
  const known=history.state?.[marker];
  if (!initialized) {
    let previous;
    try { previous=JSON.parse(read(flowKey)); } catch {}
    const cross=read(crossKey)===hash;
    erase(crossKey);
    if(previous && (known?.id===previous.id || cross)) flow=previous;
    else flow={id:globalThis.crypto?.randomUUID?.() || String(Date.now())+'-'+Math.random(),index:-1,size:0};
    initialized=true;
  }
  if(known?.id===flow.id && Number.isInteger(known.index) && known.index>=0 && known.index<flow.size){
    flow.index=known.index;
  }else{
    flow.index++;
    flow.size=flow.index+1;
    history.replaceState({...history.state,[marker]:{id:flow.id,index:flow.index}},'');
  }
  write(flowKey,JSON.stringify(flow));
  return {back:flow.index>0,forward:flow.index+1<flow.size};
}
export function followStep(direction, fallback) {
  const step=rememberStep();
  if(direction==='back'){
    if(step.back) history.back();
    else if(fallback) location.hash=fallback;
  }else if(direction==='forward' && step.forward)history.forward();
}
