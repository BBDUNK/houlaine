import {companionFigure} from './views/companionView.js';
import {esc} from './views/common.js';

export const WORMHOLE_DURATION = 780;
const preferenceKey = 'zhitu-motion-enabled-v1';
const easing = 'cubic-bezier(.22,.72,.2,1)';
const actionMotion = Object.freeze({
  idle:[800,['translateY(0)','translateY(-3px)','translateY(0)']],
  hop:[280,['translateY(0)','translateY(-13px) rotate(-5deg)','translateY(0)']],
  land:[220,['translateY(-5px) scale(1.02)','translateY(2px) scale(1.045,.95)','translateY(0) scale(1)']],
  search:[650,['translateX(0)','translateX(-5px) rotate(-4deg)','translateX(5px) rotate(4deg)','translateX(0)']],
  return:[270,['translateX(9px)','translateX(-3px)','translateX(0)']],
  reveal:[620,['scale(1.07)','scale(1)']],
  error:[0,[]],
});

export function renderCharacter(selections = {}, action = 'idle') {
  const state = Object.hasOwn(actionMotion,action) || action==='wormhole' ? action : 'idle';
  return `<span class="kanshan-character" data-kanshan-state="${state}" aria-hidden="true">${companionFigure(selections)}</span>`;
}

function figureLayer(selections) {
  return `<div class="kanshan-wormhole-scene" aria-hidden="true">
    <svg class="kanshan-wormhole-lines" viewBox="0 0 400 112" preserveAspectRatio="xMidYMid meet">
      <path d="M42 80C116 110 124 18 199 59S282 99 355 29" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 6" stroke-linecap="round"/>
      <circle cx="101" cy="83" r="2" fill="currentColor"/><circle cx="298" cy="40" r="2" fill="currentColor"/>
      <path d="M125 25v10m-5-5h10M267 82v12m-6-6h12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    </svg>
    <div class="kanshan-wormhole-gate kanshan-wormhole-gate--entry"><i></i><i></i><i></i></div>
    <div class="kanshan-wormhole-gate kanshan-wormhole-gate--exit"><i></i><i></i><i></i></div>
    <div class="kanshan-wormhole-rider">${renderCharacter(selections,'wormhole')}</div>
  </div>`;
}

export function createKanshanMotion(options = {}) {
  const doc=options.document??globalThis.document;
  const motionQuery=(options.matchMedia??globalThis.matchMedia?.bind(globalThis))?.('(prefers-reduced-motion: reduce)');
  const setTimer=options.setTimer??globalThis.setTimeout;
  const clearTimer=options.clearTimer??globalThis.clearTimeout;
  let storage=options.storage;
  if(!storage)try{storage=globalThis.localStorage;}catch{/* Optional in restricted browser contexts. */}
  let enabled=true;
  try{enabled=storage?.getItem(preferenceKey)!=='off';}catch{/* Motion can still be disabled in-memory. */}
  const reduced=()=>!enabled||Boolean(motionQuery?.matches);
  let active=null;
  const movements=new Set();
  const elementMovement=new WeakMap();

  function stopMovement(move) {
    if(!movements.delete(move))return;
    if(elementMovement.get(move.element)===move){
      elementMovement.delete(move.element);
      delete move.element.dataset.kanshanAction;
    }
    move.animation.cancel();
  }

  function finish(record, commit, restoreFocus=false) {
    if(active!==record)return false;
    active=null;
    clearTimer(record.timer);
    record.panel.remove();
    record.anchor?.classList.remove('kanshan-in-transit');
    doc.removeEventListener('keydown',record.keydown,true);
    if(commit)record.commit(record.href);
    else if(restoreFocus&&record.originFocus?.isConnected)record.originFocus.focus({preventScroll:true});
    return true;
  }

  function cancel({restoreFocus=false}={}) {
    return active?finish(active,false,restoreFocus):false;
  }

  function run({ready,href,title,selections={},anchor=null,commit}={}) {
    if(ready!==true||typeof href!=='string'||!/^#\/[a-z](?:[a-z0-9-]*)(?:[/?]|$)/i.test(href)
      ||typeof title!=='string'||!title.trim()||typeof commit!=='function')return false;
    // While the first ready destination is playing, consume repeated clicks rather than enqueue navigation.
    if(active)return true;
    if(reduced()||!doc?.body){commit(href);return true;}
    const panel=doc.createElement('section');
    panel.className='kanshan-wormhole';
    panel.setAttribute('aria-label','虫洞跃迁');
    panel.style.setProperty('--wormhole-duration',WORMHOLE_DURATION+'ms');
    panel.innerHTML=`${figureLayer(selections)}
      <div class="kanshan-wormhole-body">
        <div class="kanshan-wormhole-copy" role="status"><span>目标已就绪 · 虫洞跃迁</span><strong>${esc(title)}</strong></div>
        <div class="kanshan-wormhole-controls">
          <button type="button" data-wormhole-cancel>留在这里</button>
          <button type="button" data-wormhole-skip>跳过动画</button>
        </div>
      </div>`;
    const record={panel,anchor,originFocus:anchor??doc.activeElement,commit,href};
    record.keydown=(event)=>{
      if(event.key!=='Escape')return;
      event.preventDefault();
      event.stopPropagation();
      finish(record,false,true);
    };
    active=record;
    anchor?.classList.add('kanshan-in-transit');
    doc.body.append(panel);
    doc.addEventListener('keydown',record.keydown,true);
    const skip=panel.querySelector('[data-wormhole-skip]');
    skip.addEventListener('click',()=>finish(record,true),{once:true});
    panel.querySelector('[data-wormhole-cancel]').addEventListener('click',()=>finish(record,false,true),{once:true});
    record.timer=setTimer(()=>finish(record,true),WORMHOLE_DURATION);
    skip.focus({preventScroll:true});
    return true;
  }

  function move(element,action,{from}={}) {
    if(!element||!Object.hasOwn(actionMotion,action))return null;
    const old=elementMovement.get(element);
    if(old)stopMovement(old);
    if(reduced()||!element.animate||action==='error')return null;
    const [duration,sequence]=actionMotion[action];
    let frames=sequence.map(transform=>({transform}));
    if(from?.width&&typeof element.getBoundingClientRect==='function'){
      const to=element.getBoundingClientRect();
      if(to.width){
        const dx=from.left-to.left,dy=from.top-to.top;
        const scale=Math.min(1.35,Math.max(.7,from.width/to.width));
        frames=[{transform:`translate(${dx}px,${dy}px) scale(${scale})`},
          ...(action==='hop'?[{transform:`translate(${dx/2}px,${dy/2-11}px)`}]:[]),
          {transform:'none'}];
      }
    }
    if(action==='reveal')frames=frames.map((frame,i)=>({...frame,opacity:i ? 1 : .75}));
    element.dataset.kanshanAction=action;
    const animation=element.animate(frames,{duration,easing});
    const movement={element,animation};
    movements.add(movement);
    elementMovement.set(element,movement);
    if(animation.finished)animation.finished.then(()=>stopMovement(movement),()=>stopMovement(movement));
    return animation;
  }

  const preferences=new Map();
  function syncPreferences() {
    if(doc?.documentElement)doc.documentElement.dataset.kanshanMotion=reduced()?'off':'on';
    for(const [button,handler] of preferences){
      if(!button.isConnected){button.removeEventListener('click',handler);preferences.delete(button);continue;}
      button.setAttribute('aria-pressed',String(enabled));
      button.textContent=enabled?'旅途动画：开':'旅途动画：关';
      button.title=motionQuery?.matches?'系统已启用减少动态效果':'打开或关闭旅途动画';
    }
  }
  function syncMotion() {
    if(reduced()){
      for(const movement of movements)stopMovement(movement);
      if(active)finish(active,true);
    }
    syncPreferences();
  }

  function setEnabled(value){
    enabled=Boolean(value);
    try{storage?.setItem(preferenceKey,enabled?'on':'off');}catch{/* Optional persistence. */}
    syncMotion();
  }
  function bindPreference(button){
    if(!button)return;
    if(!preferences.has(button)){
      const handler=()=>setEnabled(!enabled);
      preferences.set(button,handler);
      button.addEventListener('click',handler);
    }
    syncPreferences();
  }

  motionQuery?.addEventListener?.('change',syncMotion);
  syncPreferences();
  function dispose(){
    cancel();
    for(const movement of movements)stopMovement(movement);
    motionQuery?.removeEventListener?.('change',syncMotion);
    for(const [button,handler] of preferences)button.removeEventListener('click',handler);
    preferences.clear();
  }
  return {run,cancel,move,reduced,setEnabled,bindPreference,dispose};
}
