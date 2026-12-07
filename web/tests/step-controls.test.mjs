import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { trailStepTargets } from '../src/stepNavigation.js';
import { choiceView } from '../src/views/choiceView.js';
import { worldlineView } from '../src/views/worldlineView.js';
import { fromHash,transition,toHash } from '../src/dot-route.js';
import { forReading,atChoice,advance } from '../src/store.js';
const q=forReading(JSON.parse(fs.readFileSync(new URL('../public/data/worldlines.json',import.meta.url),'utf8')).worldlines.find(q=>q.id==='grad-four-paths'));

test('galaxy chooser uses only labeled arrow icons and disables unavailable forward navigation',()=>{
 const html=choiceView(q,{featured:true,nav:{forward:false}});
 assert.match(html,/data-step-direction="back"[^>]+><svg/);
 assert.match(html,/data-step-direction="forward"[^>]+disabled><svg/);
 assert.doesNotMatch(html,/返回故事列表/);
 assert.doesNotMatch(choiceView(q,{featured:true,nav:{forward:true}}),/data-step-direction="forward"[^>]+disabled/);
});
test('a graduate answer returns to the graduate fork, not to the Direct Tech answer list',()=>{
 const state=advance(q,atChoice(q.id),'choose','direct-tech');
 const html=worldlineView(q,state,{person:'canxue-pdd'});
 assert.match(html,/<a class="secondary reader-back" href="#\/w\/grad-four-paths">返回上一个问题/);
 assert.doesNotMatch(html,/<a class="secondary reader-back" href="#\/w\/grad-four-paths\/direct-tech">返回上一个问题/);
});
test('a follow-on Shenzhen answer can return to the earlier question in its visited chain',()=>{
 let s=fromHash('#/network/shenzhen/rex/next');
 s=transition(s,'advance','housing');
 s=transition(s,'pick','sanrenxing');
 assert.equal(toHash(transition(s,'previous-galaxy')),'#/network/shenzhen');
});

test('arrows follow the saved route after revisiting an earlier question', () => {
 const stops = [
  { id: 'city', href: '#/w/city' },
  { id: 'city', href: '#/w/city/stay' },
  { id: 'city', href: '#/w/city/stay?person=author' },
  { id: 'rent', href: '#/answers/rent' },
  { id: 'rent', href: '#/answers/rent/solo' },
 ];
 assert.deepEqual(trailStepTargets(stops, '#/answers/rent/solo', '#/journey'), {
  back: '#/w/city', forward: undefined
 });
 assert.deepEqual(trailStepTargets(stops, '#/w/city', '#/journey'), {
  back: '#/journey', forward: '#/w/city/stay'
 });
 assert.deepEqual(trailStepTargets(stops, '#/w/city/stay', '#/journey'), {
  back: '#/w/city', forward: '#/w/city/stay?person=author'
 });
 assert.deepEqual(trailStepTargets([], undefined, '#/plaza'), { back: '#/plaza' });
});
