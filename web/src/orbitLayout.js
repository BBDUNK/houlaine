export const fullTurn=Math.PI*2;
const bound=(n,min,max)=>Math.min(Math.max(n,min),max);
export const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

export function orbitLayout(width,height,nodes,angle){
 const cx=width/2,cy=height/2;
 const mobile=width<550;
 const hub={x:cx,y:cy,halfW:Math.min(width*.22,mobile?72:112),halfH:mobile?89:114};
 const placed=nodes.map(n=>{
  const phase=n.angle+angle,leaf=n.kind==='leaf';
  const halfW=n.w/2+4,halfH=n.h/2+4;
  const radiusX=leaf?cx-halfW-5:Math.min(cx-halfW-5,width*(mobile?.25:.25));
  const radiusY=leaf?cy-halfH-9:height*(mobile?.24:.26);
  return {...n,x:cx+Math.cos(phase)*radiusX,y:cy+Math.sin(phase)*radiusY,halfW,halfH,phase};
 });
 function keepWithin(n){
  n.x=bound(n.x,n.halfW,width-n.halfW);
  n.y=bound(n.y,n.halfH,height-n.halfH);
 }
 // Preserve the orbit's order while keeping small-screen hit targets separated.
 // The fixed mascot is treated like a stationary obstacle, not another orbiting card.
 function separate(a,b,fixed=false){
  const dx=a.x-b.x,dy=a.y-b.y;
  const moveX=a.halfW+b.halfW-Math.abs(dx),moveY=a.halfH+b.halfH-Math.abs(dy);
  if(moveX<=0||moveY<=0)return;
  const axis=moveY<moveX*(mobile?1.35:1.03)?'y':'x';
  const d=(axis==='x'?dx:dy)||1;
  const shift=Math.sign(d)*(axis==='x'?moveX:moveY)*(fixed?1:.51);
  a[axis]+=shift;
  if(!fixed)b[axis]-=shift;
  keepWithin(a);
  if(!fixed)keepWithin(b);
 }
 for(let iteration=0;iteration<11;iteration++){
  for(let i=0;i<placed.length;i++)for(let j=i+1;j<placed.length;j++)separate(placed[i],placed[j]);
  for(const node of placed)separate(node,hub,true);
 }
 return placed;
}

export function orbitEdge(a,b,mode){
 const dx=b.x-a.x,dy=b.y-a.y;
 const curve=mode==='related'?.29:mode==='follow'?.12:.16;
 return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${((a.x+b.x)/2-dy*curve).toFixed(1)} ${((a.y+b.y)/2+dx*curve).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

export function spiralPath(width,height,phase){
 const dots=Array.from({length:43},(_,i)=>{
  const t=i/42;
  const r=.16+t*.84,angle=phase+t*4.85;
  const x=width/2+Math.cos(angle)*width*.47*r;
  const y=height/2+Math.sin(angle)*height*.49*r;
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
 });
 return 'M'+dots.join(' L');
}
