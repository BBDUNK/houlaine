import {atlasCoverageLabel} from './atlasJourney.js';
// Export a standalone image of the visited path; no routes or article contents are fetched.
import {productName} from './brand.js';
import {drawPosterCompanion} from './posterGear.js';

const brand='#075dd1';
const ink='#13294a';
const secondary='#466282';
const chartWidth=1080;
const chinese='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';
const palette={
 blue:['#e5f1ff','#2072d4','#164f9b'],
 jade:['#e2f5ed','#299c83','#16634f'],
 amber:['#fff1db','#c97826','#854c12'],
 violet:['#eee8ff','#8667d6','#5a41a2'],
 rose:['#ffeaf2','#b6537d','#943755'],
 cyan:['#e5f6fb','#288bab','#19647d'],
 teal:['#e2f5ed','#299c83','#16634f'],
 indigo:['#eee8ff','#8667d6','#5a41a2'],
};
const countOf=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const setFont=(ctx,size,weight=500)=>{ctx.font=weight+' '+size+'px '+chinese;};
const pathRound=(ctx,x,y,w,h,r)=>{
 r=Math.min(r,w/2,h/2);
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
 ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
};
const shape=(ctx,x,y,w,h,r,fill,border)=>{
 pathRound(ctx,x,y,w,h,r);
 if(fill){ctx.fillStyle=fill;ctx.fill();}
 if(border){ctx.strokeStyle=border;ctx.lineWidth=1.5;ctx.stroke();}
};
const txt=(ctx,value,x,y,color=ink)=>{ctx.fillStyle=color;ctx.fillText(value,x,y);};
const circle=(ctx,x,y,r,color)=>{
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
};
function halo(ctx,x,y,rx,ry,tilt,color,width=1.5){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,tilt,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function glyph(ctx,kind,tone,x,y,scale=1){
 const [,c,d]=palette[tone]??palette.blue;
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 if(kind==='galaxy'){
  halo(ctx,0,0,25,10,-0.43,c,2.6);
  halo(ctx,0,0,18,6,-0.43,c,1.6);
  circle(ctx,0,0,4.5,d);
  circle(ctx,21,-11,2.4,c);
 }else{
  const glow=ctx.createRadialGradient(-7,-8,1,0,0,18);
  glow.addColorStop(0,'#fff');glow.addColorStop(.28,c);glow.addColorStop(1,d);
  circle(ctx,0,0,16,glow);ctx.beginPath();ctx.arc(-5,-7,5,.95,2.65);ctx.strokeStyle='#ffffffa8';ctx.lineWidth=1.5;ctx.stroke();
 }
 ctx.restore();
}
function wrap(ctx,value,width,limit=Infinity){
 const normalized=String(value??'').replace(/[\u0000-\u001f\u007f\u200b]/g,' ').replace(/\s+/g,' ').trim();
 const chars=Array.from(normalized);
 const lines=[];let line='';
 for(let i=0;i<chars.length;i++){
  const ch=chars[i];
  const closing=/[，。！？；：、）》」』】〕,.!?;:%)]/.test(ch);
  const nextWidth=ctx.measureText(line+ch).width;
  if(line&&nextWidth>width&&!(closing&&nextWidth<=width+11)){
   const prior=Array.from(line);
   const disallowedEnd=/[（《「『【〔(]/.test(prior.at(-1));
   const carry=(closing||disallowedEnd)&&prior.length>1?prior.pop():'';
   line=prior.join('');
   lines.push(line.trimEnd());
   if(lines.length===limit){
    let t=line;
    while(t&&ctx.measureText(t+'…').width>width)t=Array.from(t).slice(0,-1).join('');
    lines[limit-1]=t.trimEnd()+'…';return lines;
   }
   line=(carry+ch).trimStart();
  }else line+=ch;
 }
 if(line)lines.push(line.trimEnd());
 return lines;
}
const origin=56;
const contentY=309;
function drawStars(ctx,orbitX,orbitY){
 const points=[[-172,38,2],[-149,-50,2],[-69,-88,2],[105,-69,3],[142,31,2],[68,82,2]];
 for(const [x,y,r] of points)circle(ctx,orbitX+x,orbitY+y,r,'#aac3e7');
}
function rule(ctx,y){
 ctx.beginPath();ctx.moveTo(origin,y);ctx.lineTo(chartWidth-origin,y);
 ctx.strokeStyle='#dce7f5';ctx.lineWidth=1.5;ctx.stroke();
}
function hero(ctx,atlas,mascot,selections){
 const orbitX=838,orbitY=139;
 const atmosphere=ctx.createRadialGradient(orbitX,orbitY,20,orbitX,orbitY,212);
 atmosphere.addColorStop(0,'#d7e8ff');atmosphere.addColorStop(.52,'#e7f1ff');atmosphere.addColorStop(1,'#ffffff00');
 circle(ctx,orbitX,orbitY,212,atmosphere);
 halo(ctx,orbitX,orbitY,146,48,-.27,'#abc9ee',1.5);
 halo(ctx,orbitX,orbitY,113,40,-.27,'#cbdef6',1.2);
 drawStars(ctx,orbitX,orbitY);
 if(mascot){
  const max=182,scale=Math.min(max/mascot.naturalWidth,max/mascot.naturalHeight);
  const w=mascot.naturalWidth*scale,h=mascot.naturalHeight*scale;
  drawPosterCompanion(ctx,mascot,{x:orbitX-w/2,y:orbitY-h/2,w,h,selections});
 }else glyph(ctx,'galaxy','blue',orbitX,orbitY,2.4);
 glyph(ctx,'galaxy','blue',origin+12,50,.47);
 setFont(ctx,22,750);txt(ctx,productName,origin+33,58,brand);
 setFont(ctx,24,550);txt(ctx,'本次探索走过了',origin,105,secondary);
 const metric=countOf(atlas.lightYears)+' 光年';
 setFont(ctx,85,800);
 if(ctx.measureText(metric).width>510)setFont(ctx,66,800);
 txt(ctx,metric,origin-3,190,brand);
 setFont(ctx,25,600);txt(ctx,atlasCoverageLabel(atlas),origin,228,secondary);
 rule(ctx,254);
}
function layout(ctx,nodes){
 const cols=nodes.length<=1?1:nodes.length<=16?2:nodes.length<=42?3:4;
 const gap=16,usable=chartWidth-origin*2;
 const font=cols===4?21:cols===3?23:26,leading=font+9;
 const left=cols===4?49:58;
 const rows=[];
 for(let i=0;i<nodes.length;i+=cols){
  const group=nodes.slice(i,i+cols);
  const w=(usable-gap*(group.length-1))/group.length;
  const blocks=group.map((node,j)=>{
   const title=node.title||'未命名',available=w-left-14,limit=cols===4?6:8;
   setFont(ctx,font,650);
   const lines=wrap(ctx,title,available,limit);
   if(font>21&&lines.length>1&&Array.from(lines.at(-1)).length<=2){
    setFont(ctx,font-2,650);
    const tighter=wrap(ctx,title,available,limit);
    if(tighter.length<lines.length)return {node,i:i+j,lines:tighter,textSize:font-2};
   }
   return {node,i:i+j,lines,textSize:font};
  });
  const lines=Math.max(...blocks.map(b=>b.lines.length));
  rows.push({group:blocks,w,h:Math.max(82,lines*leading+52)});
 }
 const used=rows.length ? rows.reduce((sum,row)=>sum+row.h,0)+gap*(rows.length-1) : 84;
 return {gap,leading,left,rows,height:contentY+used+34};
}
async function getMascot(value){
 if(typeof Image==='undefined')return null;
 try{
  const u=new URL(value,location.href);
  if(u.origin!==location.origin||!['http:','https:'].includes(u.protocol))return null;
  return await new Promise(resolve=>{
   const image=new Image();
   const finish=result=>{clearTimeout(timer);image.onload=image.onerror=null;resolve(result);};
   const timer=setTimeout(()=>finish(null),2400);
   image.onload=()=>finish(image.naturalWidth&&image.naturalHeight?image:null);
   image.onerror=()=>finish(null);
   image.src=u.href;
  });
 }catch{return null;}
}
function renderNodes(ctx,model,atlas){
 const {gap,leading,left,rows}=model;
 setFont(ctx,29,750);txt(ctx,'走过的路径',origin,291);
 setFont(ctx,19,600);ctx.textAlign='right';
 txt(ctx,countOf(atlas.galaxies)+' 个星系  ·  '+countOf(atlas.planets)+' 颗星球',chartWidth-origin,290,secondary);
 ctx.textAlign='left';
 let y=contentY;
 const positions=[];
 if(!rows.length){
  shape(ctx,origin,y,chartWidth-origin*2,84,12,'#f6faff','#dce7f5');
  setFont(ctx,24);txt(ctx,'还没有访问记录。',origin+23,y+51,secondary);
 }
 rows.forEach(({group,w,h},row)=>{
  group.forEach((block,j)=>{
   const column=row%2===0?j:group.length-1-j;
   positions.push({...block,x:origin+column*(w+gap),y,h,w,row});
  });
  y+=h+gap;
 });
 for(let i=0;i+1<positions.length;i++){
  const a=positions[i],b=positions[i+1],down=a.row!==b.row;
  const toRight=a.x<b.x;
  const x=down?(a.row%2===0?chartWidth-origin-27:origin+27):a.x+(toRight?a.w:0);
  const startY=down?a.y+a.h:a.y+a.h/2;
  const endX=down?x:b.x+(toRight?0:b.w);
  const endY=down?b.y:startY;
  const mx=(x+endX)/2,my=(startY+endY)/2;
  ctx.beginPath();ctx.moveTo(x,startY);ctx.lineTo(endX,endY);
  ctx.strokeStyle='#a0bceb';ctx.lineWidth=1.7;ctx.stroke();
  ctx.beginPath();
  if(down){ctx.moveTo(mx-3,my-2);ctx.lineTo(mx,my+2);ctx.lineTo(mx+3,my-2);}
  else {const d=toRight?1:-1;ctx.moveTo(mx-2*d,my-3);ctx.lineTo(mx+2*d,my);ctx.lineTo(mx-2*d,my+3);}
  ctx.strokeStyle=brand;ctx.lineWidth=1.5;ctx.stroke();
 }
 for(const {node,i,lines,textSize,x,y:top,h,w} of positions){
  const tone=palette[node.tone]??palette.blue;
  shape(ctx,x,top,w,h,13,'#f7faff','#dce7f5');
  circle(ctx,x+left/2,top+29,left===49?15:17,tone[0]);
  glyph(ctx,node.kind,node.tone,x+left/2,top+29,left===49?.49:.56);
  setFont(ctx,16,700);
  txt(ctx,String(i+1).padStart(2,'0')+'  /  '+(node.kind==='galaxy'?'星系':'星球'),x+left,top+27,tone[2]);
  setFont(ctx,textSize,650);
  lines.forEach((line,k)=>txt(ctx,line,x+left,top+57+k*leading));
 }
}
export async function renderAtlasPoster(atlas,{mascotUrl=(import.meta.env?.BASE_URL??'/')+'flight/kanshan-portrait.webp',selections={}}={}){
 const canvas=document.createElement('canvas');
 const ctx=canvas.getContext('2d');
 if(!ctx)throw new Error('当前浏览器无法绘制星图海报。');
 const nodes=(Array.isArray(atlas?.nodes)?atlas.nodes:[]).filter(n=>n?.kind==='planet'||n?.kind==='galaxy');
 const mascot=await getMascot(mascotUrl);
 // Wait for currently requested UI fonts when available, without holding up export indefinitely.
 if(document.fonts?.status==='loading')await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,450))]);
 const metrics=layout(ctx,nodes);
 // Keep both the pixel count and edge length in a range that works on mobile browsers.
 const scale=Math.min(1,8192/metrics.height,Math.sqrt(8400000/(chartWidth*metrics.height)));
 canvas.width=Math.round(chartWidth*scale);canvas.height=Math.round(metrics.height*scale);
 ctx.scale(scale,scale);ctx.textBaseline='alphabetic';
 ctx.fillStyle='#fff';
 ctx.fillRect(0,0,chartWidth,metrics.height);
 hero(ctx,atlas??{},mascot,selections);renderNodes(ctx,metrics,atlas??{});
 return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('没有生成可下载的星图图片。')),'image/png'));
}
