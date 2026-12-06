import {test} from 'node:test';
import assert from 'node:assert/strict';
import {angleDelta,fullTurn,ellipsePositions,fitEllipticalOrbit,fitQuestionTrack,orbitEdge,orbitPositions} from '../src/orbitLayout.js';

test('stable tracks are separated across a full revolution at every representative width',()=>{
 const widths=[[256,535,85,89,54],[326,535,85,89,49],[474,522,97,101,54],[650,445,132,136,57],[1010,445,154,152,55]];
 for(const [width,min,leaf,root,height] of widths){
  const nodes=[44,-44,136,224].flatMap(deg=>[0,19,-19].map((offset,i)=>({angle:(deg+offset)*Math.PI/180,w:i?leaf:root,h:height,kind:i?'leaf':'root'})));
  const track=fitQuestionTrack(width,min,nodes);
  let prior=orbitPositions(track,0);
  const first=prior;
  for(let frame=1;frame<=720;frame++){
   const next=orbitPositions(track,fullTurn*frame/720);
   for(const [i,a] of next.entries()){
    assert.ok(a.x-a.node.w/2>=0&&a.x+a.node.w/2<=width);
    assert.ok(a.y-a.node.h/2>=0&&a.y+a.node.h/2<=track.height);
    assert.ok(Math.hypot(a.x-prior[i].x,a.y-prior[i].y)<5.2,'uninterrupted position');
    for(const b of next.slice(i+1))assert.ok(Math.abs(a.x-b.x)>=(a.node.w+b.node.w)/2||Math.abs(a.y-b.y)>=(a.node.h+b.node.h)/2,'no collisions');
   }
   prior=next;
  }
  assert.ok(prior.every((n,i)=>Math.hypot(n.x-first[i].x,n.y-first[i].y)<1e-6));
  const rotation=orbitPositions(track,fullTurn/4);
  assert.notEqual(orbitEdge(first[0],first[1],'follow'),orbitEdge(rotation[0],rotation[1],'follow'));
 }
 assert.ok(Math.abs(angleDelta(3,-3)-.2831853)<1e-6);
});

test('six homepage cards stay on one elliptical contour without overlapping',()=>{
 const nodes=Array.from({length:6},(_,index)=>({angle:index*.6,w:154,h:54}));
 for(const [width,height] of [[580,244],[890,360],[1010,410]]){
  const track=fitEllipticalOrbit(width,height,nodes);
  for(let frame=0;frame<360;frame++){
   const positions=ellipsePositions(track,fullTurn*frame/360);
   for(const [i,a] of positions.entries()){
    assert.ok(Math.abs(((a.x-width/2)/track.rx)**2+((a.y-track.height/2)/track.ry)**2-1)<1e-9);
    for(const b of positions.slice(i+1))assert.ok(Math.abs(a.x-b.x)>=154||Math.abs(a.y-b.y)>=54);
   }
  }
 }
});
