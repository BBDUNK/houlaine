export function mountKnowledgeWeb(root) {
 const panel=root.querySelector('[data-question-web]');
 if(!panel)return;
 const viewport=panel.querySelector('.question-web-window');
 const world=panel.querySelector('.question-web-world');
 const center=()=>viewport.scrollTo({
  left:(world.offsetWidth-viewport.clientWidth)/2,top:(world.offsetHeight-viewport.clientHeight)/2,behavior:'instant',
 });
 center();
 panel.querySelector('[data-web-center]').addEventListener('click',center);

 let drag=null, suppressClick=false;
 viewport.addEventListener('pointerdown',event=>{
  if(event.pointerType==='touch'||event.button!==0)return;
  suppressClick=false;
  drag={pointer:event.pointerId,x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop,active:false};
 });
 viewport.addEventListener('pointermove',event=>{
  if(!drag||drag.pointer!==event.pointerId)return;
  if(!(event.buttons&1)){drag=null;viewport.classList.remove('is-panning');return;}
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(!drag.active&&Math.hypot(dx,dy)<6)return;
  if(!drag.active){
   drag.active=true;suppressClick=true;
   viewport.setPointerCapture(event.pointerId);
   viewport.classList.add('is-panning');
  }
  viewport.scrollTo({left:drag.left-dx,top:drag.top-dy,behavior:'instant'});
 });
 function end(){drag=null;viewport.classList.remove('is-panning');}
 for(const event of ['pointerup','pointercancel','lostpointercapture','pointerleave'])
  viewport.addEventListener(event,e=>{if(event!=='pointerleave'||!drag?.active)end(e);});
 viewport.addEventListener('click',event=>{
  if(!suppressClick||event.detail===0)return;
  suppressClick=false;event.preventDefault();event.stopImmediatePropagation();
 },true);
 viewport.addEventListener('dragstart',event=>event.preventDefault());
 viewport.addEventListener('keydown',event=>{
  if(event.target!==viewport)return;
  const step={ArrowLeft:[-100,0],ArrowRight:[100,0],ArrowUp:[0,-85],ArrowDown:[0,85]}[event.key];
  if(event.key==='Home'){event.preventDefault();center();}
  else if(step){event.preventDefault();viewport.scrollBy(...step);}
 });

 const mark=id=>{
  for(const edge of panel.querySelectorAll('.question-edge'))edge.classList.toggle('is-connected',Boolean(id&&(edge.dataset.from===id||edge.dataset.to===id)));
 };
 for(const anchor of panel.querySelectorAll('[data-node]')){
  for(const event of ['pointerenter','focus'])anchor.addEventListener(event,()=>mark(anchor.dataset.node));
  for(const event of ['pointerleave','blur'])anchor.addEventListener(event,()=>mark(''));
 }
}
