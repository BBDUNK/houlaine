import {angleDelta,fullTurn,orbitEdge,orbitLayout,spiralPath} from './orbitLayout.js';

export function mountKnowledgeWeb(root) {
 const panel=root.querySelector('[data-question-web]');
 if(!panel)return;
 const viewport=panel.querySelector('.question-web-window');
 const world=panel.querySelector('.question-web-world');
 const svg=panel.querySelector('svg');
 const links=[...panel.querySelectorAll('[data-node]')];
 const edges=[...panel.querySelectorAll('.question-edge')];
 const spirals=[...panel.querySelectorAll('.question-spirals path')];
 const spin=panel.querySelector('[data-web-spin]');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let playing=!reduced.matches,visible=true,hovering=false,drag=null,suppressClick=false;
 let angle=0,clock=0,w=0,h=0,nodes=[];
 const measure=()=>{
  w=world.clientWidth;h=world.clientHeight;
  svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
  nodes=links.map(link=>({id:link.dataset.node,link,angle:Number(link.dataset.angle),kind:link.classList.contains('question-node--root')?'root':'leaf',w:link.offsetWidth,h:link.offsetHeight}));
  draw();
 };
 function draw(){
  if(!w||!h)return;
  const map=new Map([['center',{x:w/2,y:h/2}]]);
  for(const n of orbitLayout(w,h,nodes,angle)){
   n.link.style.transform=`translate3d(${n.x-n.w/2}px,${n.y-n.h/2}px,0)`;
   map.set(n.id,n);
  }
  for(const edge of edges){
   const {from,to}=edge.dataset;
   const mode=edge.classList.contains('question-edge--related')?'related':edge.classList.contains('question-edge--follow')?'follow':'start';
   edge.setAttribute('d',orbitEdge(map.get(from),map.get(to),mode));
  }
  spirals.forEach((line,i)=>line.setAttribute('d',spiralPath(w,h,angle+i*fullTurn/3)));
  viewport.dataset.orbitAngle=angle.toFixed(4);
 }
 const setPlaying=value=>{playing=value;spin.setAttribute('aria-pressed',String(value));};
 setPlaying(playing);
 spin.addEventListener('click',()=>setPlaying(!playing));
 const syncMotion=()=>setPlaying(!reduced.matches);
 reduced.addEventListener('change',syncMotion);
 panel.querySelector('[data-web-center]').addEventListener('click',()=>{angle=0;draw();});
 viewport.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')hovering=true;});
 viewport.addEventListener('pointerleave',()=>{hovering=false;if(!drag?.active)drag=null;});
 viewport.addEventListener('pointerdown',event=>{
  if(event.button!==0||!event.isPrimary)return;
  suppressClick=false;
  const box=viewport.getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height/2;
  drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,cx,cy,active:false};
 });
 viewport.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  if(!drag.active&&Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<6)return;
  if(!drag.active){
   drag.active=true;suppressClick=true;
   viewport.setPointerCapture(event.pointerId);
   viewport.classList.add('is-panning');
  }
  const x=event.clientX-drag.cx,y=event.clientY-drag.cy;
  const px=drag.x-drag.cx,py=drag.y-drag.cy;
  const d=angleDelta(Math.atan2(py,px),Math.atan2(y,x));
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  angle=(angle+(Math.min(Math.hypot(x,y),Math.hypot(px,py))<44||Math.abs(d)>.7?(dx+dy*.65)*.008:d))%fullTurn;
  drag.x=event.clientX;drag.y=event.clientY;
  draw();
 });
 function end(){drag=null;viewport.classList.remove('is-panning');}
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
  if(event.key==='Home'){event.preventDefault();angle=0;draw();}
  else if(step){event.preventDefault();angle=(angle+step*Math.PI/10)%fullTurn;draw();}
 });
 const mark=id=>{
  for(const edge of edges)edge.classList.toggle('is-connected',Boolean(id&&(edge.dataset.from===id||edge.dataset.to===id)));
 };
 for(const link of links){
  for(const event of ['pointerenter','focus'])link.addEventListener(event,()=>mark(link.dataset.node));
  for(const event of ['pointerleave','blur'])link.addEventListener(event,()=>mark(''));
 }
 const size=new ResizeObserver(measure);size.observe(world);
 const view=new IntersectionObserver(rows=>{visible=rows[0].isIntersecting;});view.observe(world);
 function animate(now){
  if(!panel.isConnected){size.disconnect();view.disconnect();reduced.removeEventListener('change',syncMotion);return;}
  const elapsed=clock?Math.min(now-clock,40):0;
  clock=now;
  if(playing&&visible&&!document.hidden&&!hovering&&!drag&&!viewport.contains(document.activeElement)){
   angle=(angle+elapsed*.000056)%fullTurn;
   draw();
  }
  requestAnimationFrame(animate);
 }
 measure();
 requestAnimationFrame(animate);
}
