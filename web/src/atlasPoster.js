// Export a standalone image of the visited path; no routes or article contents are fetched.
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
const gradient=(ctx,x1,y1,x2,y2,a,b)=>{
 const g=ctx.createLinearGradient(x1,y1,x2,y2);g.addColorStop(0,a);g.addColorStop(1,b);return g;
};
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
  if(line&&ctx.measureText(line+ch).width>width){
   lines.push(line);
   if(lines.length===limit){
    let t=line;
    while(t&&ctx.measureText(t+'…').width>width)t=Array.from(t).slice(0,-1).join('');
    lines[limit-1]=t.trimEnd()+'…';return lines;
   }
   line=ch===' '?'':ch;
  }else line+=ch;
 }
 if(line)lines.push(line.trimEnd());
 return lines;
}
function drawStars(ctx){
 const points=[[650,77,3],[993,71,4],[759,269,3],[700,201,2],[976,251,2],[641,298,2],[867,60,3],[961,325,4]];
 for(const [x,y,d] of points){
  ctx.beginPath();ctx.moveTo(x-d,y);ctx.lineTo(x+d,y);ctx.moveTo(x,y-d);ctx.lineTo(x,y+d);
  ctx.strokeStyle='#81a9de';ctx.lineWidth=1.35;ctx.lineCap='round';ctx.stroke();
 }
}
function hero(ctx,atlas,mascot){
 shape(ctx,38,36,1004,365,32,gradient(ctx,68,50,1010,368,'#ffffff','#dfecff'),'#c7def9');
 const orbitX=865,orbitY=218;
 circle(ctx,orbitX,orbitY,112,'#d5e8ff');
 circle(ctx,orbitX,orbitY,93,'#eaf4ff');
 halo(ctx,orbitX,orbitY,163,60,-.33,'#a5cafa',1.6);
 halo(ctx,orbitX,orbitY,147,58,-.33,'#bbd7f5',1.6);
 halo(ctx,orbitX,orbitY,112,110,0,'#c4dcfa',1.15);
 drawStars(ctx);
 if(mascot){
  const max=213,scale=Math.min(max/mascot.naturalWidth,max/mascot.naturalHeight);
  const w=mascot.naturalWidth*scale,h=mascot.naturalHeight*scale;
  ctx.save();ctx.shadowColor='#1937552f';ctx.shadowBlur=13;ctx.shadowOffsetY=10;
  ctx.drawImage(mascot,orbitX-w/2,orbitY-h/2-3,w,h);
  ctx.restore();
  shape(ctx,800,330,130,35,18,'#ffffffdb','#d3e4fa');
  setFont(ctx,17,600);ctx.textAlign='center';txt(ctx,'刘看山同行',865,353,secondary);ctx.textAlign='left';
 }else glyph(ctx,'galaxy','blue',865,218,2.2);
 shape(ctx,78,71,113,40,20,'#e4f0ff');
 setFont(ctx,20,700);txt(ctx,'知途',101,98,brand);
 glyph(ctx,'galaxy','blue',161,91,.38);
 setFont(ctx,72,800);txt(ctx,'知识星图',75,180);
 setFont(ctx,22,550);txt(ctx,'起始问题',79,219,secondary);
 setFont(ctx,28,700);
 const topic=wrap(ctx,atlas.topic||'从已访问的经历出发',596,2);
 topic.forEach((line,i)=>txt(ctx,line,78,255+i*34));
 const stats=[
  ['探索度',countOf(atlas.jumps)+' 跳'],['星系',String(countOf(atlas.galaxies))],['星球',String(countOf(atlas.planets))],
 ];
 stats.forEach(([label,val],i)=>{
  const x=78+i*158;
  shape(ctx,x,325,146,49,12,'#fff','#d5e6f9');
  setFont(ctx,17,600);txt(ctx,label,x+12,356,secondary);
  setFont(ctx,22,750);ctx.textAlign='right';txt(ctx,val,x+134,357,brand);ctx.textAlign='left';
 });
}
function layout(ctx,nodes){
 const cols=nodes.length<=1?1:nodes.length<=16?2:nodes.length<=42?3:4;
 const gap=18,origin=56,usable=chartWidth-origin*2;
 const w=(usable-gap*(cols-1))/cols;
 const font=cols===4?20:cols===3?22:24,leading=font+8;
 const left=cols===4?54:64;
 setFont(ctx,font,650);
 const blocks=nodes.map((node,i)=>({node,i,lines:wrap(ctx,node.title||'未命名',w-left-14,cols===4?6:8)}));
 const rows=[];
 for(let i=0;i<blocks.length;i+=cols){
  const group=blocks.slice(i,i+cols);
  const lines=Math.max(...group.map(b=>b.lines.length));
  rows.push({group,h:Math.max(cols===4?104:108,lines*leading+57)});
 }
 const contentY=497;
 return {cols,gap,origin,w,font,leading,left,rows,contentY,height:contentY+Math.max(106,rows.reduce((sum,row)=>sum+row.h+gap,0))+112};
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
function renderNodes(ctx,layoutData){
 const {gap,origin,w,font,leading,left,rows,contentY}=layoutData;
 setFont(ctx,31,750);txt(ctx,'走过的路径',origin,462);
 setFont(ctx,19,600);ctx.textAlign='right';txt(ctx,'按访问顺序排列',chartWidth-origin,463,secondary);ctx.textAlign='left';
 let y=contentY;
 const positions=[];
 if(!rows.length){
  shape(ctx,origin,y,chartWidth-origin*2,104,16,'#ffffff','#d4e4f9');
  setFont(ctx,24);txt(ctx,'还没有访问记录。',origin+26,y+61,secondary);
 }
 rows.forEach((row,rowIndex)=>{
  row.group.forEach((block,j)=>{
   const column=rowIndex%2===0?j:layoutData.cols-1-j;
   positions.push({...block,x:origin+column*(w+gap),y,h:row.h,row:rowIndex});
  });
  y+=row.h+gap;
 });
 for(let i=0;i+1<positions.length;i++){
  const a=positions[i],b=positions[i+1],down=a.row!==b.row;
  const toRight=a.x<b.x;
  const x=down?a.x+w/2:a.x+(toRight?w:0);
  const startY=down?a.y+a.h:a.y+a.h/2;
  const endX=down?x:b.x+(toRight?0:w);
  const endY=down?b.y:startY;
  const mx=(x+endX)/2,my=(startY+endY)/2;
  ctx.beginPath();ctx.moveTo(x,startY);ctx.lineTo(endX,endY);
  ctx.strokeStyle='#75a8ee';ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();
  if(down){ctx.moveTo(mx-3,my-2);ctx.lineTo(mx,my+2);ctx.lineTo(mx+3,my-2);}
  else {const d=toRight?1:-1;ctx.moveTo(mx-2*d,my-3);ctx.lineTo(mx+2*d,my);ctx.lineTo(mx-2*d,my+3);}
  ctx.strokeStyle=brand;ctx.lineWidth=1.6;ctx.stroke();
 }
 for(const {node,i,lines,x,y:top,h} of positions){
  const tone=palette[node.tone]??palette.blue;
  shape(ctx,x,top,w,h,18,'#fff','#d5e6f8');
  shape(ctx,x+13,top+16,left-23,37,10,tone[0]);
  glyph(ctx,node.kind,node.tone,x+left/2+1,top+34,layoutData.cols===4?.55:.61);
  setFont(ctx,16,700);txt(ctx,(node.kind==='galaxy'?'星系':'星球')+'  /  '+String(i+1).padStart(2,'0'),x+left,top+34,tone[2]);
  setFont(ctx,font,650);
  lines.forEach((line,k)=>txt(ctx,line,x+left,top+64+k*leading));
 }
 const foot=layoutData.height-58;
 ctx.beginPath();ctx.moveTo(origin,foot-26);ctx.lineTo(chartWidth-origin,foot-26);ctx.strokeStyle='#cadaee';ctx.lineWidth=1;ctx.stroke();
 glyph(ctx,'galaxy','blue',origin+16,foot+1,.52);
 setFont(ctx,18,650);txt(ctx,'知途  ·  记录实际访问的问题与回答',origin+40,foot+8,secondary);
}
export async function renderAtlasPoster(atlas,{mascotUrl=(import.meta.env?.BASE_URL??'/')+'flight/kanshan-portrait.webp'}={}){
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
 ctx.fillStyle=gradient(ctx,0,0,chartWidth,metrics.height,'#eff6ff','#f7faff');
 ctx.fillRect(0,0,chartWidth,metrics.height);
 hero(ctx,atlas??{},mascot);renderNodes(ctx,metrics);
 return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('没有生成可下载的星图图片。')),'image/png'));
}
