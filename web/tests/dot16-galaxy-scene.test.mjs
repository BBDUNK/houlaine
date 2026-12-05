import assert from 'node:assert/strict';
import test from 'node:test';
import {choiceView} from '../src/views/choiceView.js';
import {answersView} from '../src/views/discoveryCards.js';
import {readerTrail} from '../src/views/galaxyScene.js';

const a={id:'a',author:'真实署名',title:'真实回答',url:'https://www.zhihu.com/question/1234/answer/5678',summary:'这是原本已存在的导读。',voteUpCount:24};
const question={id:'two-routes',format:'answers',title:'这个问题如何选择？',branches:[
 {id:'one',name:'第一个选项',answers:[a]},
 {id:'two',name:'第二个选项',answers:[{...a,id:'b',gender:'man'}]},
 {id:'unreadable',name:'没有材料',answers:[]},
]};
test('local galaxy and text list expose the same readable routes and source counts',()=>{
 const html=choiceView({...question,routes:question.branches},{featured:true});
 assert.equal(html.match(/data-scene-planet=/g).length,2);
 assert.equal(html.match(/data-scene-row=/g).length,2);
 assert.equal(html.match(/1 位答主/g).length,2);
 assert.match(html,/aria-pressed="true" aria-label="第一个选项"/);
 assert.match(html,/data-scene-row="one" data-scene-selected/);
 assert.match(html,/#\/answers\/two-routes\/two/);
 assert.doesNotMatch(html,/没有材料/);
});
test('deep author link preserves source near the beginning without turning author into planet',()=>{
 const html=answersView(question,'one','a',null,{dynamic:true});
 assert.match(html,/<h1>这个问题如何选择？<\/h1>/);
 assert.match(html,/第一个选项.*真实署名/s);
 assert.match(html,/data-author-id="a"/);
 assert.match(html,/scene-answer-mark/);
 assert.doesNotMatch(html,/class="compact-planet"/);
 assert.match(html,/scene-answer-source.*知乎原文.*这是原本已存在的导读/s);
});
test('reader trail renders only real question stops on the active route',()=>{
 const html=readerTrail([
  {id:'previous',kind:'galaxy',title:'上一题',href:'#/w/previous'},
  {id:'previous',kind:'galaxy',symbol:'route',title:'上一题某路线',href:'#/w/previous/a'},
  {id:'now',kind:'galaxy',title:'当前问题',href:'#/answers/now'},
  {id:'now',kind:'planet',symbol:'answer',title:'某回答',href:'#/answers/now/a?person=real'},
  {id:'future',kind:'galaxy',title:'旧分支尾巴',href:'#/answers/future'},
 ],'#/answers/now/a?person=real',{id:'now'});
 assert.match(html,/#\/w\/previous/);
 assert.match(html,/aria-current="location">当前问题/);
 assert.doesNotMatch(html,/某路线|某回答|旧分支尾巴/);
});
