import {at,fullTurn,roundedTrack} from './orbitLayout.js';

const order=['love','phone','choice','storage'];
const start=-.055;
const bound=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));

function arrange(nodes){
 return order.flatMap((id,group)=>{
  const root=nodes.find(n=>n.id===id);
  const children=nodes.filter(n=>n.parent===id).sort((a,b)=>a.angle-b.angle);
  if(!root)return [];
  return [
   {...root,phase:group/4},
   ...children.map((n,i)=>({...n,phase:group/4+(i===0?-1/16:1/16)})),
  ];
 });
}

function position(routers,node,phase){
 return at(node.kind==='root'?routers.inner:routers.outer,start+node.phase+phase);
}

function clear(nodes,routers,onlyInner=false){
 const packed=onlyInner?nodes.filter(n=>n.kind==='root'):nodes;
 for(let f=0;f<360;f++){
  const points=packed.map(n=>position(routers,n,f/360));
  for(let i=0;i<packed.length;i++)for(let j=i+1;j<packed.length;j++){
   if(Math.abs(points[i].x-points[j].x)<(packed[i].w+packed[j].w)/2+4&&
      Math.abs(points[i].y-points[j].y)<(packed[i].h+packed[j].h)/2+4)return false;
  }
 }
 return true;
}

// Independently fit two constant-speed tracks when the viewport changes.
// Previous and next questions retain their place in each group while orbiting.
export function compactQuestionMap(width,viewportWidth,nodes,viewportHeight=820){
 const slots=arrange(nodes);
 const roots=slots.filter(n=>n.kind==='root'),leaves=slots.filter(n=>n.kind==='leaf');
 const dimensions=cards=>[Math.max(44,...cards.map(n=>n.w)),Math.max(32,...cards.map(n=>n.h))];
 const [rw,rh]=dimensions(roots),[lw,lh]=dimensions(leaves);
 const innerWidth=Math.min(288,viewportWidth);
 let inner;
 for(let innerHeight=162;innerHeight<=238;innerHeight+=6){
  inner=roundedTrack(innerWidth,innerHeight,rw,rh);
  if(clear(slots,{inner},true))break;
 }
 let height=bound(Math.round(viewportHeight*.35),274,332),outer;
 const floor=height;
 for(;height<=floor+120;height+=8){
  outer=roundedTrack(width,height,lw,lh);
  if(clear(slots,{inner,outer})||height===floor+120)break;
 }
 return {width,height,slots,inner,outer};
}

export function mobileOrbitPositions(track,angle){
 return track.slots.map(node=>{
  const p=position(track,node,angle/fullTurn);
  return {node,x:track.width/2+p.x,y:track.height/2+p.y};
 });
}
