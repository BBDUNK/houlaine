import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compactQuestionMap,mobileOrbitPositions} from '../src/compactQuestionMap.js';
import {wisdom} from '../src/siteWisdom.js';
const groupAngles=[44,136,224,316];
const groups=['love','phone','choice','storage'];
function questions(rootWidth,rootHeight){
 return groups.flatMap((id,i)=>[
  {id,kind:'root',w:rootWidth,h:rootHeight,angle:groupAngles[i]},
  {id:id+'-a',kind:'leaf',parent:id,w:111,h:49,angle:groupAngles[i]-20},
  {id:id+'-b',kind:'leaf',parent:id,w:111,h:51,angle:groupAngles[i]+20},
 ]);
}
test('mobile orbit fits all four roots at rest and across a full turn',()=>{
 for(const [size,rw,rh,vh] of [[250,96,46,720],[264,96,45,740],[332,104,47,844],[420,104,48,900],[548,104,48,1024]]){
  const scene=compactQuestionMap(650,size,questions(rw,rh),vh);
  assert.ok(scene.height<=390);
  const first=mobileOrbitPositions(scene,0);
  const quarter=mobileOrbitPositions(scene,Math.PI/2);
  assert.ok(first.every((p,i)=>Math.hypot(p.x-quarter[i].x,p.y-quarter[i].y)>25));
  for(let f=0;f<360;f++){
   const positions=mobileOrbitPositions(scene,Math.PI*2*f/360);
   for(const [i,a] of positions.entries()){
    assert.ok(a.y-a.node.h/2>=0&&a.y+a.node.h/2<=scene.height);
    if(a.node.kind==='root')assert.ok(Math.abs(a.x-scene.width/2)+a.node.w/2<size/2);
    for(const b of positions.slice(i+1))assert.ok(Math.abs(a.x-b.x)>=(a.node.w+b.node.w)/2||Math.abs(a.y-b.y)>=(a.node.h+b.node.h)/2);
   }
  }
 }
});
test('wisdom links its source while displaying the author without a title',()=>{
 assert.ok(wisdom.every(q=>q.by&&!/[《》]/u.test(q.by)&&q.source.startsWith('https://')));
});
