import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {answersView} from '../src/views/discoveryCards.js';
import {votesFor} from '../src/views/compactReader.js';

const load = name => JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url))).collections;

test('the verified original answer count follows the same Zhihu answer into both collections',()=>{
 const primary=load('answer-collections').find(x=>x.id==='single-or-marriage');
 const mirrored=load('relationship-exploration').find(x=>x.branches.some(b=>b.answers.some(p=>p.author==='muccc')));
 assert.ok(primary && mirrored);
 for(const item of [primary,mirrored]){
  const route=item.branches.find(b=>b.answers.some(p=>p.author==='muccc'));
  const muccc=route.answers.find(p=>p.author==='muccc');
  const votes=votesFor(muccc);
  assert.ok(Number.isSafeInteger(votes) && votes>=0);
  assert.match(answersView({...item,format:'answers'},route.id),new RegExp('muccc[\\s\\S]{0,260}'+new Intl.NumberFormat('zh-CN').format(votes)+' 赞同'));
 }
});
