import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compactQuestionMap} from '../src/compactQuestionMap.js';

const groups=['choice','storage','phone','love'];
const items=groups.flatMap(id=>[
 {id,kind:'root',w:104,h:45},
 {id:id+'-a',kind:'leaf',parent:id,w:111,h:49},
 {id:id+'-b',kind:'leaf',parent:id,w:111,h:53},
]);
test('four centered roots fit every narrow screen and all questions keep clear targets',()=>{
 for(const size of [240,264,298,332,420,548]){
  const {height,width,positions}=compactQuestionMap(650,size,items);
  assert.equal(height,244);
  assert.equal(positions.length,12);
  for(const [i,a] of positions.entries()){
   assert.ok(a.y-a.node.h/2>=0&&a.y+a.node.h/2<=height);
   assert.ok(a.x-a.node.w/2>=0&&a.x+a.node.w/2<=width);
   if(a.node.kind==='root')assert.ok(Math.abs(a.x-width/2)+a.node.w/2<size/2);
   else assert.ok(Math.abs(a.x-width/2)>200);
   for(const b of positions.slice(i+1))assert.ok(Math.abs(a.x-b.x)>=(a.node.w+b.node.w)/2||Math.abs(a.y-b.y)>=(a.node.h+b.node.h)/2);
  }
 }
});
