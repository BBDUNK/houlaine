export const fullTurn=Math.PI*2;
export const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const turn=value=>((value%1)+1)%1;
const sampleCount=720;

// Arc-length parameterization in card-sized units. The corners and straight
// sections share tangents, so the cards never swap lanes or run into each other.
function roundedTrack(width,height,maxW,maxH){
 const ux=maxW+6,uy=maxH+6;
 const rx=(width-maxW-14)/2/ux,ry=(height-maxH-14)/2/uy;
 const r=Math.min(rx*.88,ry*.88,1.16);
 const points=[];
 let length=0;
 const add=(x,y)=>{
  const p=points.at(-1);
  if(p)length+=Math.hypot(x-p.x,y-p.y);
  points.push({x,y,length});
 };
 for(let quadrant=0;quadrant<4;quadrant++){
  const sx=quadrant===0||quadrant===3?1:-1,sy=quadrant<2?1:-1;
  for(let k=0;k<=56;k++){
   const theta=(quadrant+k/56)*Math.PI/2;
   add(sx*(rx-r)+Math.cos(theta)*r,sy*(ry-r)+Math.sin(theta)*r);
  }
 }
 add(points[0].x,points[0].y);
 let i=0;
 return Array.from({length:sampleCount+1},(_,n)=>{
  const s=length*n/sampleCount;
  while(i<points.length-2&&points[i+1].length<s)i++;
  const a=points[i],b=points[i+1],p=(s-a.length)/(b.length-a.length||1);
  return {x:(a.x+(b.x-a.x)*p)*ux,y:(a.y+(b.y-a.y)*p)*uy};
 });
}

function at(table,phase){
 const value=turn(phase)*sampleCount,index=Math.floor(value),rest=value-index;
 const a=table[index],b=table[index+1];
 return {x:a.x+(b.x-a.x)*rest,y:a.y+(b.y-a.y)*rest};
}

function initialOrder(nodes){
 return [...nodes].sort((a,b)=>turn(a.angle/fullTurn)-turn(b.angle/fullTurn));
}

function pointFor(table,slot,phase,count,inset) {
 const point=at(table,phase+slot/count-.11);
 return {x:point.x*inset,y:point.y*inset};
}

function fits(table,nodes,inset){
 const count=nodes.length;
 for(let frame=0;frame<sampleCount;frame++){
  const phase=frame/sampleCount;
  const coords=nodes.map((node,i)=>pointFor(table,i,phase,count,node.kind==='root'?inset:1));
  for(let i=0;i<count;i++)for(let j=i+1;j<count;j++){
   // The six pixel margin absorbs the distance between the proof samples.
   if(Math.abs(coords[i].x-coords[j].x)<(nodes[i].w+nodes[j].w)/2+6&&Math.abs(coords[i].y-coords[j].y)<(nodes[i].h+nodes[j].h)/2+6)return false;
  }
 }
 return true;
}

export function fitQuestionTrack(width,minHeight,nodes){
 const order=initialOrder(nodes);
 const maxW=Math.max(44,...order.map(n=>n.w)),maxH=Math.max(34,...order.map(n=>n.h));
 const inset=width<400?.988:width<650?.965:.91;
 let height=minHeight,table;
 // Refit only on resize or when card dimensions change. No collision detection
 // or ad hoc position nudges happen while dragging or animating.
 for(let step=0;step<21;step++){
  table=roundedTrack(width,height,maxW,maxH);
  if(fits(table,order,inset)||step===20)break;
  height+=26;
 }
 return {width,height,order,table,inset};
}

export function orbitPositions(track,angle){
 const {width,height,order,table,inset}=track;
 const phase=angle/fullTurn, cx=width/2,cy=height/2;
 return order.map((node,i)=>{
  const p=pointFor(table,i,phase,order.length,node.kind==='root'?inset:1);
  return {node,x:cx+p.x,y:cy+p.y};
 });
}

export function orbitEdge(a,b,mode){
 const dx=b.x-a.x,dy=b.y-a.y;
 const curve=mode==='related'?.24:mode==='follow'?.13:.14;
 return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${((a.x+b.x)/2-dy*curve).toFixed(1)} ${((a.y+b.y)/2+dx*curve).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

// A quiet spiral backdrop. Compute its geometry once; only its transform
// changes as the question links move.
export function spiralPath(phase){
 return 'M'+Array.from({length:54},(_,i)=>{
  const t=i/53,r=20+t*80,angle=phase+t*4.75;
  return `${(Math.cos(angle)*r).toFixed(2)} ${(Math.sin(angle)*r).toFixed(2)}`;
 }).join(' L');
}
