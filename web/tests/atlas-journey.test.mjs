import {test} from 'node:test';
import assert from 'node:assert/strict';
import {atlasOf} from '../src/atlasJourney.js';
import {atlasActions,atlasDialog} from '../src/views/atlasView.js';
import {fromHash,transition,toHash} from '../src/dot-route.js';

const galaxy=(id,title,step='')=>({id,title,kind:'galaxy',href:'#/answers/'+id+step,tone:'blue'});
const planet=(id,title,num)=>({id,title,kind:'planet',href:'#/answers/'+id+'?person='+num,tone:'jade'});
const a=galaxy('a','第一问'),branch=galaxy('a','第一问的分支','/branch'),one=planet('a','第一位答主',1);
const b=galaxy('b','第二问'),two=planet('b','第二位答主',2);
test('poster uses the saved active path only and counts actual topic jumps, not planets or branch headings',()=>{
 const stops=[a,branch,one,b,two],path=atlasOf({stops,trailCursor:two.href});
 assert.deepEqual(path.nodes.map(x=>x.title),[a,branch,one,b,two].map(x=>x.title));
 assert.deepEqual([path.galaxies,path.planets,path.jumps,path.topic],[3,2,1,'第一问']);
 const returned=atlasOf({stops,trailCursor:one.href});
 assert.deepEqual([returned.galaxies,returned.planets,returned.jumps],[2,1,0]);
 assert.deepEqual(returned.nodes.map(x=>x.title),[a,branch,one].map(x=>x.title));
 assert.deepEqual(atlasOf({stops,trailCursor:'#/absent'}).nodes,[]);
});
test('network root and branch aliases never create false jumps',()=>{
 const v=[{id:'shenzhen',href:'#/network/shenzhen',title:'深圳',kind:'galaxy'},
  {id:'network:shenzhen',href:'#/network/shenzhen?from=plaza',title:'深圳',kind:'galaxy'},
  {id:'housing',href:'#/network/housing',title:'住房',kind:'galaxy'}];
 assert.equal(atlasOf({stops:v,trailCursor:v[2].href}).jumps,1);
 const after=fromHash('#/network/shenzhen/rex/next');
 assert.equal(toHash(transition(after,'resume-answer')),'#/network/shenzhen/rex');
});
test('continue is a blue primary action; finish follows and route text is escaped',()=>{
 const html=atlasActions({href:'#/answers/topic/route?person=42'});
 assert.match(html,/<a class="primary" href="#\/answers\/topic\/route\?person=42">返回刚才的回答继续探索/);
 assert.ok(html.indexOf('返回刚才')<html.indexOf('结束本次探索，生成知识星图'));
 const view=atlasDialog({nodes:[{kind:'planet',title:'<甲>'}],jumps:0,planets:1,galaxies:0});
 assert.match(view,/下载 PNG 海报|&lt;甲&gt;/);
 assert.doesNotMatch(view,/<甲>/);
});
