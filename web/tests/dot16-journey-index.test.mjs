import test from 'node:test';
import assert from 'node:assert/strict';
import {explorationReport,journeyIndex} from '../src/views/explorationView.js';

const row=(author,provenance,id)=>({author,provenance,title:'题目 '+author,kind:'outcome',
 href:'#/answers/'+id,source:'https://www.zhihu.com/question/101/answer/'+id,
 outcome:'有来源的结果',check:'接下来还要核对什么？'});
test('map uses only actual visited authors with matching targets for current and saved paths',()=>{
 const html=explorationReport([row('实时答主','live',1234),row('精选答主','curated',2345)],[row('已保存答主','curated',3456)]);
 for(const tag of ['visited-0','visited-1','saved-0']){
  assert.ok(html.includes('id="'+tag+'"'));
  assert.match(html,new RegExp('data-action="report-node" data-value="'+tag+'"'));
  assert.match(html,new RegExp('data-action="report-where" data-value="'+tag+'"'));
 }
 assert.match(html,/实时检索.*已有精选/s);
 assert.match(html,/当前路径.*已保存的另一条路径/s);
 assert.equal(journeyIndex([]),'');
});
test('map author names and accessible labels are escaped',()=>{
 const html=journeyIndex([row('<script>','live',1234)]);
 assert.doesNotMatch(html,/<script>/);
 assert.match(html,/&lt;script&gt;/);
});
