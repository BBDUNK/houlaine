import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeCatalog} from '../src/discovery.js';
import {forReading} from '../src/store.js';
import {indexExperiences} from '../src/exploration.js';
import {scoreTransition} from '../../shared/state-match.mjs';

const read=name=>JSON.parse(fs.readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const catalog=makeCatalog(read('worldlines').worldlines.map(forReading),[
 ...read('knowledge-samples').collections,...read('answer-collections').collections,...read('zhihu-edition').collections,
]);
const nodes=indexExperiences(catalog);
const lookup=(name,field)=>nodes.find(x=>x[field]&&x.author.toLowerCase().includes(name.toLowerCase()));
const pairs=[
 ['九曜','还好啊累','related_constraint'],
 ['残雪饮冰','曲误郎顾','related_constraint'],
 ['曲误郎顾','童先生','related_constraint'],
 ['还好啊累','慧泉','related_constraint'],
 ['慧泉','小颜','related_constraint'],
 ['lara','沁人茄子','state_match'],
 ['沁人茄子','自在','related_constraint'],
 ['向阳花开','外太空的金山','related_constraint'],
 ['ryyTech','林本兔','related_constraint'],
 ['鞋底破了','鱼阿',null],
 ['九曜','外太空的金山',null],
 ['慧泉','沁人茄子',null],
 ['向阳花开','曲误郎顾',null],
 ['汪撕兔','慧泉',null],
];
test('curated evidence audit: fourteen pairs across real, cited responses',()=>{
 for(const [from,to,expected] of pairs){
  const origin=lookup(from,'end'),target=lookup(to,'start');
  assert.ok(origin,from);assert.ok(target,to);
  assert.equal(scoreTransition(origin,target)?.kind??null,expected,from+' → '+to);
 }
});
test('refuses same source, absent evidence and explicitly incompatible conditions',()=>{
 const a=lookup('lara','end'),b=lookup('沁人茄子','start');
 assert.ok(a&&b);
 assert.equal(scoreTransition(a,{...b,source:a.source}),null);
 assert.equal(scoreTransition(a,{...b,start:{...b.start,evidence:''}}),null);
 assert.equal(scoreTransition({...a,end:{...a.end,conditions:['工作城市：深圳']}},{...b,start:{...b.start,conditions:['工作城市：上海']}}),null);
});
