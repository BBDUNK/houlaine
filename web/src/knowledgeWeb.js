import {angleDelta,fitQuestionTrack,fullTurn,orbitEdge,orbitLanes,orbitPositions,spiralPath} from './orbitLayout.js';

export function mountKnowledgeWeb(root) {
 const panel=root.querySelector('[data-question-web]');
 if(!panel)return;
 const viewport=panel.querySelector('.question-web-window');
 const svg=panel.querySelector('svg');
 const lanes=[...panel.querySelectorAll('.question-lanes path')];
 const links=[...panel.querySelectorAll('[data-node]')];
 const edges=[...panel.querySelectorAll('.question-edge')].map(el=>({
  el,from:el.dataset.from,to:el.dataset.to,mode:el.classList.contains('question-edge--related')?'related':el.classList.contains('question-edge--follow')?'follow':'start',
 }));
 const backdrop=panel.querySelector('.question-spiral-frame');
 const spiral=backdrop.querySelector('.question-spirals');
 [...spiral.children].forEach((path,i)=>path.setAttribute('d',spiralPath(i*fullTurn/3)));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let visible=false,hovering=false,drag=null,suppressClick=false,angle=0,clock=0,request=0,dirty=false,track=null,signature='';
 const run=()=>visible&&!document.hidden&&!reduce.matches&&!hovering&&!drag&&!viewport.contains(document.activeElement);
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
  for(const {node,x,y} of orbitPositions(track,angle)){
   node.link.style.transform=`translate3d(${(x-node.w/2).toFixed(2)}px,${(y-node.h/2).toFixed(2)}px,0)`;
   centers.set(node.id,{x,y});
  }
  for(const {el,from,to,mode} of edges)el.setAttribute('d',orbitEdge(centers.get(from),centers.get(to),mode));
  spiral.setAttribute('transform',`rotate(${(angle*180/Math.PI).toFixed(2)})`);
  viewport.dataset.orbitAngle=angle.toFixed(4);
 }

 function measure(){
  if(!panel.isConnected){stop();return;}
  const width=viewport.clientWidth;
  const min=parseFloat(getComputedStyle(viewport).getPropertyValue('--orbit-min-height'));
  if(!width||!min)return;
  const cards=links.map(link=>({id:link.dataset.node,link,angle:Number(link.dataset.angle),kind:link.classList.contains('question-node--root')?'root':'leaf',w:link.offsetWidth,h:link.offsetHeight}));
  const key=[width,min,...cards.flatMap(n=>[n.w,n.h])].join('/');
  if(key===signature)return;
  signature=key;track=fitQuestionTrack(width,min,cards);
  viewport.style.height=track.height+'px';
  svg.setAttribute('viewBox',`0 0 ${width} ${track.height}`);
  orbitLanes(track).forEach((path,i)=>lanes[i].setAttribute('d',path));
  backdrop.setAttribute('transform',`translate(${width/2} ${track.height/2}) scale(${width*.00478} ${track.height*.00472})`);
  draw();viewport.dataset.ready='true';
 }

 viewport.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hovering=true;schedule();}});
 viewport.addEventListener('pointerleave',()=>{hovering=false;if(!drag?.active)drag=null;schedule();});
 viewport.addEventListener('pointerdown',event=>{
  if(event.button!==0||!event.isPrimary)return;
  suppressClick=false;
  const box=viewport.getBoundingClientRect();
  drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,cx:box.left+box.width/2,cy:box.top+box.height/2,active:false};
  schedule();
 });
 viewport.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  if(!drag.active&&Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<6)return;
  if(!drag.active){
   drag.active=true;suppressClick=true;
   viewport.setPointerCapture(event.pointerId);viewport.classList.add('is-panning');
  }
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
  size.disconnect();view.disconnect();life.disconnect();
  reduce.removeEventListener('change',schedule);
  document.removeEventListener('visibilitychange',schedule);
  if(request)cancelAnimationFrame(request);
 }
 reduce.addEventListener('change',schedule);
 document.addEventListener('visibilitychange',schedule);
 measure();
}
