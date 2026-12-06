import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {knowledgeWebView} from '../src/views/knowledgeWebView.js';
import {wisdom,pickWisdom} from '../src/siteWisdom.js';

test('the map uses a real scroll region, decorative SVGs and a centering control',()=>{
 const view=knowledgeWebView([],'<img alt="">');
 assert.match(view,/tabindex="0" role="region" aria-label="可拖动的知识网"/);
 assert.match(view,/<svg[^>]+aria-hidden="true" focusable="false"/);
 assert.match(view,/data-web-center>回到刘看山/);
 assert.doesNotMatch(view,/人生选择|消费与生活/);
 const css=readFileSync(new URL('../src/styles/knowledge-web.css',import.meta.url),'utf8');
 assert.match(css,/question-edge--related\{[^}]+stroke-dasharray/);
});
test('site-wide wisdom rotates once per hash and keeps the quote on reload',()=>{
 const first=pickWisdom(null,'#/');
 const second=pickWisdom(first,'#/ask');
 assert.notEqual(first.index,second.index);
 assert.equal(pickWisdom(second,'#/ask').index,second.index);
 assert.equal(pickWisdom({route:'#/plaza',index:wisdom.length-1},'#/').index,0);
 assert.ok(wisdom.every(q=>q.source.startsWith('https://')&&/[一-龯]/u.test(q.line)));
});
