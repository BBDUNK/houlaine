import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { homeDescription, homeFocus, homeLead, homeTagline, productName } from '../src/brand.js';
import { flightSteps, loadFlight, selectedGear } from '../src/flight.js';
import { shareQuestion } from '../src/share.js';
import { fromHash } from '../src/dot-route.js';
import { renderDot } from '../src/dot-view.js';

test('the website, pilot reader and shared text use 知途, with the choice-to-question positioning',async()=>{
 assert.equal(productName,'知途');
 assert.equal(homeLead+homeFocus,'答案之外，还有整个世界。');
 assert.equal(homeDescription,'循着知乎的真实回答，发现更多未知的问题。');
 assert.equal(homeTagline,'每一个答案，都是下一段旅途的起点。');
 assert.equal(homeFocus,'还有整个世界。');
 const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/<title>知途/);
 assert.match(html,/rel="icon"[^>]+zhitu-mark\.png/);
 assert.ok(html.includes('>我的旅途</a>'));
 assert.doesNotMatch(html,/知径/);
 assert.match(renderDot(fromHash('#/network/shenzhen')),/aria-label="知途，返回首页"/);
 let share;
 await shareQuestion({id:'grad-four-paths',title:'大学毕业四岔口'}, {origin:'https://example.com',pathname:'/'},
   {share(v){share=v;}});
 assert.equal(share.title,'知途');
 assert.match(share.text,/《知途》大学毕业四岔口/);
});
test('only the hat step is simplified; old small-town selections map to the broad group',()=>{
 assert.deepEqual(flightSteps[1].options.map(v=>v.label),['乡村或小城','大城市','在多地长大']);
 assert.ok(flightSteps[2].options.some(option=>option.id==='family-care'));
 const backup=globalThis.localStorage;
 Object.defineProperty(globalThis,'localStorage',{value:{getItem(){return JSON.stringify({selections:{childhood:'small-town',fork:'first-job'}})}},configurable:true});
 try {
   const flight=loadFlight();
   assert.equal(flight.selections.childhood,'rural');
   assert.equal(flight.selections.fork,'first-job');
   assert.equal(selectedGear(flight.selections)[0].option.label,'乡村或小城');
 } finally {
   if(backup===undefined) delete globalThis.localStorage;
   else Object.defineProperty(globalThis,'localStorage',{value:backup,configurable:true});
 }
});