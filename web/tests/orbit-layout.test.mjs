import {test} from 'node:test';
import assert from 'node:assert/strict';
import {angleDelta,orbitEdge,orbitLayout,spiralPath} from '../src/orbitLayout.js';
test('question nodes rotate around one fixed center and stay inside the viewport',()=>{
 const nodes=Array.from({length:12},(_,i)=>({id:i,angle:i*Math.PI/6,w:i%3?104:112,h:54,kind:i%3?'leaf':'root'}));
 for(const [w,h] of [[260,520],[326,520],[760,500],[1010,500]]){
  const start=orbitLayout(w,h,nodes,0);
  const turned=orbitLayout(w,h,nodes,Math.PI/2);
  assert.ok(start.every((n,i)=>Math.hypot(n.x-turned[i].x,n.y-turned[i].y)>30));
  for(const n of turned){
   assert.ok(n.x-n.halfW>=0&&n.x+n.halfW<=w);
   assert.ok(n.y-n.halfH>=0&&n.y+n.halfH<=h);
  }
  assert.notEqual(orbitEdge(start[0],start[1],'follow'),orbitEdge(turned[0],turned[1],'follow'));
  assert.notEqual(spiralPath(w,h,0),spiralPath(w,h,Math.PI/2));
 }
 assert.ok(Math.abs(angleDelta(3,-3)-.2831853)<1e-6);
});
