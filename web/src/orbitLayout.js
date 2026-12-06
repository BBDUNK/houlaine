export const fullTurn=Math.PI*2;
export const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const turn=value=>((value%1)+1)%1;
const sampleCount=720;

// Arc-length parameterization in card-sized units. The corners and straight
// sections share tangents, so the cards never swap lanes or run into each other.
export function roundedTrack(width,height,maxW,maxH){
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

export function at(table,phase){
 const value=turn(phase)*sampleCount,index=Math.floor(value),rest=value-index;
 const a=table[index],b=table[index+1];
 return {x:a.x+(b.x-a.x)*rest,y:a.y+(b.y-a.y)*rest};
}

function initialOrder(nodes){
 return [...nodes].sort((a,b)=>turn(a.angle/fullTurn)-turn(b.angle/fullTurn));
}

function pointFor(table,slot,phase,count,inset) {
 const point=at(table,phase+slot/count-.11);
 return {x:point.x*inset[0],y:point.y*inset[1]};
}

function fits(table,nodes,inset){
 const count=nodes.length;
 for(let frame=0;frame<sampleCount;frame++){
  const phase=frame/sampleCount;
  const coords=nodes.map((node,i)=>pointFor(table,i,phase,count,node.kind==='root'?inset:[1,1]));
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
 const preferred=width<295?[.79,.985]:width<400?[.66,.94]:width<550?[.59,.87]:width<840?[.79,.91]:[.56,.66];
 const contours=[preferred,[.79,.94],[.84,.969],[.9,.985]];
 // Cap the preferred height before testing a shallower inner contour. Each
 // contour still has a separate track, including on the foldable cover widths.
 for(const inset of contours){
  for(let step=0;step<=7;step++){
   const height=minHeight+step*26;
   const table=roundedTrack(width,height,maxW,maxH);
   if(fits(table,order,inset))return {width,height,order,table,inset};
  }
 }
 const inset=contours.at(-1);
 for(let step=8;step<=20;step++){
  const height=minHeight+step*26;
  const table=roundedTrack(width,height,maxW,maxH);
  if(fits(table,order,inset)||step===20)return {width,height,order,table,inset};
 }
}

export function orbitPositions(track,angle){
 const {width,height,order,table,inset}=track;
 const phase=angle/fullTurn, cx=width/2,cy=height/2;
 return order.map((node,i)=>{
  const p=pointFor(table,i,phase,order.length,node.kind==='root'?inset:[1,1]);
  return {node,x:cx+p.x,y:cy+p.y};
 });
}

export function fitEllipticalOrbit(width,minHeight,nodes){
 const order=initialOrder(nodes);
 const maxWidth=Math.max(44,...nodes.map(node=>node.w));
 const maxHeight=Math.max(34,...nodes.map(node=>node.h));
 const rx=Math.min(270,(width-maxWidth-18)*.41);
 const maxHeightLimit=minHeight+240;
 for(let height=minHeight;height<=maxHeightLimit;height+=12){
  const ry=(height-maxHeight-24)*.42;
  const track={width,height,order,rx,ry};
  const fits=Array.from({length:180},(_,frame)=>frame*fullTurn/180).every(angle=>{
   const positions=ellipsePositions(track,angle);
   return positions.every((a,i)=>positions.slice(i+1).every(b=>
    Math.abs(a.x-b.x)>=(a.node.w+b.node.w)/2+6 ||
    Math.abs(a.y-b.y)>=(a.node.h+b.node.h)/2+6
   ));
  });
  if(fits||height===maxHeightLimit)return track;
 }
}

export function ellipsePositions({width,height,order,rx,ry},angle){
 return order.map((node,index)=>{
  const phase=angle+(index/order.length-.11)*fullTurn;
  return {node,x:width/2+rx*Math.cos(phase),y:height/2+ry*Math.sin(phase)};
 });
}

export function orbitEdge(a,b,mode){
 const dx=b.x-a.x,dy=b.y-a.y;
 const curve=mode==='related'?.24:mode==='follow'?.11:.14;
 const control={x:(a.x+b.x)/2-dy*curve,y:(a.y+b.y)/2+dx*curve};
 const xy=p=>`${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
 if(mode!=='follow')return `M${xy(a)} Q${xy(control)} ${xy(b)}`;
 // Split the curve for a direction mark, without adding another painted line.
 const mix=(x,y,t)=>({x:x.x+(y.x-x.x)*t,y:x.y+(y.y-x.y)*t});
 const left=mix(a,control,.55),right=mix(control,b,.55),mid=mix(left,right,.55);
 return `M${xy(a)} Q${xy(left)} ${xy(mid)} Q${xy(right)} ${xy(b)}`;
}
