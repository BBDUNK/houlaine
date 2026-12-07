import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {homeMascotClips, mascotSinglePlay, shuffleMascotClips} from '../src/homeMascot.js';

test('home mascot uses all four clips before repeating, with no repeat at a shuffle boundary',()=>{
 const expected=homeMascotClips.map(clip=>clip.name).sort();
 for (const random of [()=>0,()=>.4,()=>.999]) {
  for (const previous of expected) {
   const deck=shuffleMascotClips(previous,random);
   assert.deepEqual(deck.map(clip=>clip.name).sort(),expected);
   assert.notEqual(deck[0].name,previous);
  }
 }
});

test('existing GIFs retain their animation data but no longer contain the infinite loop extension',()=>{
 for (const {name} of homeMascotClips) {
  const original=readFileSync(new URL('../public/kanshan/'+name+'.gif',import.meta.url));
  const single=Buffer.from(mascotSinglePlay(original));
  assert.ok(original.includes('NETSCAPE2.0'));
  assert.ok(!single.includes('NETSCAPE2.0'));
  assert.equal(single.length,original.length-19);
  assert.equal(single.subarray(0,6).toString(),'GIF89a');
  assert.equal(single.at(-1),0x3b);
 }
});

test('transparent WebP clips play once and are less than half the source GIF size',()=>{
 for(const {name} of homeMascotClips){
  const path=ext=>new URL('../public/kanshan/'+name+'.'+ext,import.meta.url);
  const fast=readFileSync(path('webp')), original=readFileSync(path('gif'));
  assert.equal(fast.subarray(0,4).toString(),'RIFF');
  assert.equal(fast.subarray(8,12).toString(),'WEBP');
  assert.ok(fast[20]&0x10,'alpha channel');
  const anim=fast.indexOf(Buffer.from('ANIM'));
  assert.ok(anim>12);
  assert.equal(fast.readUInt16LE(anim+12),1);
  assert.ok(fast.length<original.length*.45);
 }
});
