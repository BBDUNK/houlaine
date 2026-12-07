import {selectedGear} from './flight.js';

// Canvas counterparts of the relative sizes, layers and colors in styles/planets.css.
// Using the same gear choice records as companionFigure keeps alternative paths in sync.
const fabrics={
 green:['#a1c6a4','#58836d','#285540'],
 blue:['#a2cafa','#4c82c7','#244c86'],
 purple:['#c6b5e7','#8b74b8','#554276'],
 amber:['#fbd5a0','#db9951','#935925'],
 coral:['#f5bfb3','#d8887e','#964f54'],
};
const bagSpecs={
 education:{r:[.34,.36,.20,.23]},
 'domestic-grad':{w:31,r:[.05,.08,.08,.09]},
 'abroad-grad':{w:37,h:35,r:[.40,.35,.22,.24]},
 'first-job':{y:54,h:21,r:[.12,.12,.12,.12]},
 'career-change':{y:52,w:39,h:23,r:[.10,.10,.10,.10]},
 city:{y:49,w:24,h:38,r:[.16,.16,.16,.16]},
 relationships:{y:52,r:[.18,.16,.38,.35]},
 later:{y:41,w:19,h:38,r:[.45,.45,.14,.14],angle:-23},
};
function path(ctx,x,y,w,h,r){
 const radii=r.map(v=>Math.min(v*Math.min(w,h),Math.min(w,h)/2));
 ctx.beginPath();
 if(typeof ctx.roundRect==='function'){ctx.roundRect(x,y,w,h,radii);return;}
 ctx.moveTo(x+radii[0],y);
 ctx.arcTo(x+w,y,x+w,y+h,radii[1]);ctx.arcTo(x+w,y+h,x,y+h,radii[2]);
 ctx.arcTo(x,y+h,x,y,radii[3]);ctx.arcTo(x,y,x+w,y,radii[0]);ctx.closePath();
}
function form(ctx,x,y,w,h,r,fill,stroke){
 path(ctx,x,y,w,h,r);
 ctx.fillStyle=fill;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.55;ctx.stroke();}
}
function oval(ctx,x,y,w,h,fill){
 ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
}
function fabric(ctx,w,h,tone){
 const g=ctx.createLinearGradient(0,0,w,h);
 g.addColorStop(0,tone[0]);g.addColorStop(.62,tone[1]);g.addColorStop(1,tone[2]);return g;
}
function local(ctx,x,y,w,h,angle){
 ctx.translate(x+w/2,y+h/2);
 ctx.rotate(angle*Math.PI/180);
 ctx.translate(-w/2,-h/2);
}
function stripe(ctx,x,y,w,h,tone,vertical){
 ctx.save();path(ctx,x,y,w,h,[.08,.08,.08,.08]);ctx.clip();
 ctx.fillStyle=tone[0];ctx.fillRect(x,y,w,h);
 ctx.fillStyle=tone[1];
 if(vertical){for(let i=0;i<w;i+=3.1)ctx.fillRect(x+i,y,1.6,h);}
 else {for(let i=0;i<h;i+=2.3)ctx.fillRect(x,y+i,w,1.05);}
 ctx.restore();
}
function bag(ctx,option){
 const spec=bagSpecs[option.id]??{}, tone=fabrics[option.tone]??fabrics.blue;
 const {y=45,w=33,h=33,r=[.24,.22,.24,.28],angle=-10}=spec;
 ctx.save();local(ctx,8,y,w,h,angle);
 ctx.beginPath();
 ctx.moveTo(w*.20,h*.1);ctx.quadraticCurveTo(w*.20,-h*.15,w*.43,-h*.15);
 ctx.quadraticCurveTo(w*.67,-h*.15,w*.67,h*.1);
 ctx.strokeStyle=tone[2];ctx.lineWidth=1.15;ctx.stroke();
 form(ctx,0,0,w,h,r,fabric(ctx,w,h,tone));
 ctx.beginPath();ctx.moveTo(w*.12,h*.18);ctx.quadraticCurveTo(w*.20,h*.055,w*.36,h*.045);
 ctx.strokeStyle='#ffffff54';ctx.lineWidth=.8;ctx.stroke();
 if(option.id==='domestic-grad')stripe(ctx,w*.13,h*.23,w*.74,h*.54,['#e5eefc',tone[1]],true);
 else if(option.id==='city')stripe(ctx,w*.28,h*.15,w*.44,h*.72,tone,false);
 else if(option.id==='later')oval(ctx,w*.5,h*.12,w*.47,h*.14,tone[0]);
 else {
  let [x,t,ww,hh]=[.11,.38,.68,.42],r2=[.14,.14,.14,.14];
  if(option.id==='career-change'){[x,t,ww,hh]=[.12,.37,.76,.37];r2=[.07,.07,.07,.07];}
  if(['relationships','family-care'].includes(option.id)){[x,t,ww,hh]=[.04,.12,.92,.44];r2=[.12,.08,.44,.44];}
  form(ctx,w*x,h*t,w*ww,h*hh,r2,tone[0],tone[2]);
 }
 ctx.restore();
}
function hat(ctx,option){
 const tone=fabrics[option.tone]??fabrics.blue;
 const pilot=option.id==='moving-childhood', cap=option.id==='city-childhood';
 const h=pilot?25:21,w=38;
 ctx.save();local(ctx,30,pilot?8:9,w,h,-10);
 const crown=fabric(ctx,w,h,tone);
 ctx.beginPath();ctx.moveTo(w*.03,h*.88);
 ctx.bezierCurveTo(-w*.05,h*.46,w*(cap?.13:.1),-h*.035,w*.49,0);
 ctx.bezierCurveTo(w*.84,-h*.05,w*1.02,h*.4,w*.97,h*.88);
 ctx.quadraticCurveTo(w*.88,h,w*.55,h);ctx.quadraticCurveTo(w*.20,h,w*.03,h*.88);
 ctx.fillStyle=crown;ctx.fill();
 if(pilot){
  form(ctx,w*.84,h*.42,w*.21,h*.74,[.30,.35,.70,.60],tone[2]);
  form(ctx,w*.12,h*.30,w*.76,h*.31,[.46,.46,.46,.46],'#f7f3fc',tone[2]);
 }else if(cap){
  ctx.save();ctx.translate(w*.91,h*.83);ctx.rotate(7*Math.PI/180);
  oval(ctx,0,0,w*.53,h*.19,tone[2]);ctx.restore();
 }else{
  oval(ctx,w*.50,h*.87,w*.78,h*.14,tone[2]);
  ctx.save();ctx.translate(w*.22,h*.32);ctx.rotate(-23*Math.PI/180);
  ctx.beginPath();ctx.moveTo(-w*.10,h*.10);ctx.quadraticCurveTo(-w*.04,-h*.22,w*.13,-h*.15);
  ctx.quadraticCurveTo(w*.09,h*.14,-w*.10,h*.10);ctx.fillStyle='#d9e7ad';ctx.fill();ctx.restore();
 }
 ctx.restore();
}

export function drawPosterCompanion(ctx,image,{x,y,w,h,selections}){
 const [{option:head},{option:pack}]=selectedGear(selections);
 ctx.save();ctx.translate(x,y);ctx.scale(w/100,h/100);
 if(pack)bag(ctx,pack);
 ctx.save();ctx.shadowColor='#1937552f';ctx.shadowBlur=13;ctx.shadowOffsetY=10;
 ctx.drawImage(image,0,0,100,100);ctx.restore();
 if(head)hat(ctx,head);
 ctx.restore();
}
