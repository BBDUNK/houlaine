import {angleDelta,fitQuestionTrack,fullTurn,orbitEdge,orbitPositions} from './orbitLayout.js';
import {compactQuestionMap,mobileOrbitPositions} from './compactQuestionMap.js';
import {mountHomeMascot} from './homeMascot.js';

export function mountKnowledgeWeb(root) {
 const panel=root.querySelector('[data-question-web]');
 if(!panel)return;
 const stopMascot=mountHomeMascot(panel);
 const viewport=panel.querySelector('.question-web-window');
 const world=viewport.querySelector('.question-web-world');
 const svg=panel.querySelector('svg');
 const links=[...panel.querySelectorAll('[data-node]')];
 const edges=[...panel.querySelectorAll('.question-edge')].map(el=>({
  el,from:el.dataset.from,to:el.dataset.to,mode:el.classList.contains('question-edge--related')?'related':el.classList.contains('question-edge--follow')?'follow':'start',
 }));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let visible=false,hovering=false,drag=null,suppressClick=false,angle=0,clock=0,request=0,dirty=false,track=null,signature='';
 let panning=false,scrollTimer=0,priorViewportWidth=0;
 const run=()=>track&&visible&&!document.hidden&&!reduce.matches&&!hovering&&!drag&&!scrollTimer&&!viewport.contains(document.activeElement);
 const schedule=()=>{if(!request)request=requestAnimationFrame(frame)};
 const invalidate=()=>{dirty=true;schedule();};

 function frame(now){
  request=0;
  if(!panel.isConnected){stop();return;}
  if(run()){
   const delta=clock?Math.min(now-clock,35):0;
   angle=(angle+delta*.000053)%fullTurn;
   clock=now;dirty=true;
  }else clock=0;
  if(dirty){dirty=false;draw();}
  if(run())schedule();
 }

 function draw(){
  if(!track)return;
  const centers=new Map([['center',{x:track.width/2,y:track.height/2}]]);
  for(const {node,x,y} of (track.slots?mobileOrbitPositions(track,angle):orbitPositions(track,angle))){
   node.link.style.transform=`translate3d(${(x-node.w/2).toFixed(2)}px,${(y-node.h/2).toFixed(2)}px,0)`;
   centers.set(node.id,{x,y});
  }
  for(const {el,from,to,mode} of edges)el.setAttribute('d',orbitEdge(centers.get(from),centers.get(to),mode));
  viewport.dataset.orbitAngle=angle.toFixed(4);
 }

 function measure(){
  if(!panel.isConnected){stop();return;}
  const width=world.clientWidth;
  const viewportWidth=viewport.clientWidth;
  const min=parseFloat(getComputedStyle(viewport).getPropertyValue('--orbit-min-height'));
  if(!width||!min)return;
  const compact=parseFloat(getComputedStyle(viewport).getPropertyValue("--map-compact"))===1;
  viewport.toggleAttribute('data-compact',compact);
  const cards=links.map(link=>({id:link.dataset.node,parent:link.dataset.parent,link,angle:Number(link.dataset.angle),kind:link.classList.contains('question-node--root')?'root':'leaf',w:link.offsetWidth,h:link.offsetHeight}));
  const screenHeight=Math.round(window.innerHeight/24)*24;
  const key=[width,viewportWidth,min,compact?screenHeight:0,...cards.flatMap(n=>[n.w,n.h])].join('/');
  if(key===signature)return;
  const bias=panning&&track?viewport.scrollLeft+priorViewportWidth/2-track.width/2:0;
  signature=key;track=compact?compactQuestionMap(width,viewportWidth,cards,screenHeight):fitQuestionTrack(width,min,cards);priorViewportWidth=viewportWidth;
  panning=width>viewportWidth+1;
  viewport.dataset.mapMode=panning?'pan':'orbit';
  viewport.setAttribute('aria-label',panning?'可左右滑览的知识网':'可旋转的知识网');
  world.style.height=track.height+'px';
  viewport.style.height=track.height+(panning?7:0)+'px';
  if(panning)viewport.scrollLeft=(width-viewportWidth)/2+bias;
  svg.setAttribute('viewBox',`0 0 ${width} ${track.height}`);
  draw();viewport.dataset.ready='true';
 }

 viewport.addEventListener('scroll',()=>{
  if(!panning)return;
  clearTimeout(scrollTimer);
  scrollTimer=setTimeout(()=>{scrollTimer=0;schedule();},360);
 });
 viewport.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hovering=true;schedule();}});
 viewport.addEventListener('pointerleave',()=>{hovering=false;if(!drag?.active)drag=null;schedule();});
 viewport.addEventListener('pointerdown',event=>{
  if(event.button!==0||!event.isPrimary||(panning&&event.pointerType==='touch'))return;
  suppressClick=false;
  const box=viewport.getBoundingClientRect();
  drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,cx:box.left+box.width/2,cy:box.top+box.height/2,left:viewport.scrollLeft,active:false};
  schedule();
 });
 viewport.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  if(!drag.active&&Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<6)return;
  if(!drag.active){
   drag.active=true;suppressClick=true;
   viewport.setPointerCapture(event.pointerId);viewport.classList.add('is-panning');
  }
  if(panning){viewport.scrollLeft=drag.left-(event.clientX-drag.startX);return;}
  const x=event.clientX-drag.cx,y=(event.clientY-drag.cy)*.8;
  const px=drag.x-drag.cx,py=(drag.y-drag.cy)*.8;
  const delta=angleDelta(Math.atan2(py,px),Math.atan2(y,x));
  angle=(angle+(Math.min(Math.hypot(x,y),Math.hypot(px,py))<42||Math.abs(delta)>.68?(event.clientX-drag.x+(event.clientY-drag.y)*.6)*.008:delta))%fullTurn;
  drag.x=event.clientX;drag.y=event.clientY;
  invalidate();
 });
 function end(){drag=null;viewport.classList.remove('is-panning');schedule();}
 for(const event of ['pointerup','pointercancel'])viewport.addEventListener(event,end);
 viewport.addEventListener('lostpointercapture',event=>{if(event.target===viewport)end();});
 viewport.addEventListener('click',event=>{
  if(!suppressClick||event.detail===0)return;
  suppressClick=false;event.preventDefault();event.stopImmediatePropagation();
 },true);
 viewport.addEventListener('dragstart',event=>event.preventDefault());
 viewport.addEventListener('keydown',event=>{
  if(event.target!==viewport)return;
  const step={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[event.key];
  if(panning){
   if(event.key==='Home'){event.preventDefault();viewport.scrollLeft=(track.width-viewport.clientWidth)/2;}
   else if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();viewport.scrollLeft+=step*Math.max(90,viewport.clientWidth*.28);}
   return;
  }
  if(event.key==='Home'){event.preventDefault();angle=0;invalidate();}
  else if(step){event.preventDefault();angle=(angle+step*Math.PI/15)%fullTurn;invalidate();}
 });
 for(const event of ['focusin','focusout'])viewport.addEventListener(event,schedule);
 const mark=id=>{
  for(const edge of edges)edge.el.classList.toggle('is-connected',Boolean(id&&(edge.from===id||edge.to===id)));
 };
 for(const link of links){
  for(const event of ['pointerenter','focus'])link.addEventListener(event,()=>mark(link.dataset.node));
  for(const event of ['pointerleave','blur'])link.addEventListener(event,()=>mark(''));
 }
 const size=new ResizeObserver(measure);size.observe(viewport);
 const view=new IntersectionObserver(rows=>{visible=rows[0].isIntersecting;schedule();});view.observe(viewport);
 const life=new MutationObserver(()=>{if(!panel.isConnected)stop();});life.observe(root,{childList:true});
 function stop(){
  stopMascot();
  size.disconnect();view.disconnect();life.disconnect();
  reduce.removeEventListener('change',schedule);
  document.removeEventListener('visibilitychange',schedule);
  window.removeEventListener('resize',measure);
  clearTimeout(scrollTimer);
  if(request)cancelAnimationFrame(request);
 }
 reduce.addEventListener('change',schedule);
 document.addEventListener('visibilitychange',schedule);
 window.addEventListener('resize',measure);
 measure();
}
