import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {knowledgeWebView} from '../src/views/knowledgeWebView.js';

test('the decorative web follows four connected trails with visible branch nodes and no interactions',()=>{
 const svg=knowledgeWebView();
 assert.match(svg,/<svg[^>]+aria-hidden="true" focusable="false"/);
 assert.equal((svg.match(/class="knowledge-web-signal" d="M500 194/g)??[]).length,4);
 assert.equal((svg.match(/class="knowledge-web-node/g)??[]).length,28);
 assert.match(svg,/class="knowledge-web-cross"/);
 assert.doesNotMatch(svg,/<a\b|tabindex/);
 const css=readFileSync(new URL('../src/styles/flight.css',import.meta.url),'utf8');
 assert.match(css,/@media \(prefers-reduced-motion: no-preference\) \{\s+\.knowledge-web-signal \{ animation: knowledge-web-propagate/);
});
