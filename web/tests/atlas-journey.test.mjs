import {test} from 'node:test';
import assert from 'node:assert/strict';
import {atlasOf,atlasUniverse,atlasCoverageLabel} from '../src/atlasJourney.js';
import {atlasActions,atlasDialog} from '../src/views/atlasView.js';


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
});
test('only the compact red poster action remains; download precedes restart and route text is escaped',()=>{
 const html=atlasActions();
 assert.match(html,/<button class="atlas-generate" type="button" data-action="generate-atlas">结束探索，生成海报/);
 assert.doesNotMatch(html,/返回刚才|换答主|知识星图/);
 const view=atlasDialog({nodes:[{kind:'planet',title:'<甲>'}],lightYears:20,explored:1,total:200,coverage:.5,planets:1,galaxies:0});
 assert.match(view,/你的探索海报/);
 assert.match(view,/本次探索走过了 <b>20<\/b> 光年/);
 assert.match(view,/已探索本期星域的 0\.5%/);
 assert.match(view,/问乎-探索海报\.png/);
 assert.ok(view.indexOf('下载 PNG 海报')<view.indexOf('开始新的探索！'));
 assert.match(view,/&lt;甲&gt;/);
 assert.doesNotMatch(view,/<甲>/);
});

test('the poster rewards travel while counting a question only once toward real corpus coverage',()=>{
 const universe=new Set(['a','b','other-1','other-2','other-3','other-4','other-5','other-6']);
 const stops=[a,branch,one,b,two];
 const full=atlasOf({stops,trailCursor:two.href},[],universe);
 const rewind=atlasOf({stops,trailCursor:one.href},[],universe);
 assert.deepEqual([full.lightYears,full.explored,full.total,full.coverage],[64,2,8,25]);
 assert.equal(atlasCoverageLabel(full),'已探索本期星域的 25%');
 assert.deepEqual([rewind.lightYears,rewind.explored,rewind.coverage],[20,1,12.5]);
 const copies=[one,{...one}];
 assert.equal(atlasOf({stops:copies,trailCursor:one.href},[],universe).lightYears,20);
});
test('universe counts only unique readable questions and known Shenzhen questions',()=>{
 const good={id:'a',branches:[{answers:[{}]}]};
 const universe=atlasUniverse([good,{...good},{id:'hot-no-read',branches:[{answers:[]}]},{...good,id:'private',isPrivateImport:true}]);
 assert.equal(universe.size,5);
 assert.ok(universe.has('network:shenzhen'));
 assert.ok(!universe.has('hot-no-read')&&!universe.has('private'));
 assert.equal(atlasCoverageLabel({coverage:.025}),'已探索本期星域不足 0.1%');
});
