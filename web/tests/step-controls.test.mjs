import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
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
 assert.match(html,/<a class="secondary" href="#\/w\/grad-four-paths">返回上一个星系/);
 assert.doesNotMatch(html,/<a class="secondary" href="#\/w\/grad-four-paths\/direct-tech">返回上一个星系/);
});
test('a follow-on Shenzhen answer can return to the earlier question in its visited chain',()=>{
 let s=fromHash('#/network/shenzhen/rex/next');
 s=transition(s,'advance','housing');
 s=transition(s,'pick','sanrenxing');
 assert.equal(toHash(transition(s,'previous-galaxy')),'#/network/shenzhen');
});
