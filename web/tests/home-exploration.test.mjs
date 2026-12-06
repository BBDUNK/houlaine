import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {knowledgeMapModel} from '../src/views/knowledgeWebView.js';
import {makeCatalog} from '../src/discovery.js';
import {parseHash} from '../src/router.js';
import {asExploreCollections} from '../../shared/explore-sources.mjs';
import {sourceRef} from '../../shared/ask-schema.mjs';
const load=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url),'utf8'));
const catalog=makeCatalog(load('worldlines').worldlines,[
 ...load('answer-collections').collections,...load('knowledge-samples').collections,...load('relationship-exploration').collections,
 ...asExploreCollections(load('explore-archive').groups)
]);

test('two life questions and their four follow-ups link to source-backed answers',()=>{
 const graph=knowledgeMapModel(catalog);
 assert.equal(graph.nodes.filter(n=>n.kind==='root').length,2);
 assert.equal(graph.nodes.filter(n=>n.kind==='leaf').length,4);
 assert.equal(graph.edges.filter(n=>n.kind==='start').length,2);
 assert.equal(graph.edges.filter(n=>n.kind==='follow').length,4);
 assert.equal(graph.edges.filter(n=>n.kind==='related').length,4);
 assert.deepEqual(graph.nodes.filter(n=>n.kind==='root').map(n=>parseHash(n.href).id),['graduate-or-work','rel-next-starting']);
 for(const node of graph.nodes){
  const route=parseHash(node.href),topic=catalog.find(x=>x.id===route.id);
  assert.ok(topic);
  assert.ok(topic.branches.filter(x=>!route.branch||route.branch===x.id).some(b=>(b.answers??b.narrators).some(person=>sourceRef(person.url??person.sourceUrl)?.id)));
 }
 assert.deepEqual(graph.nodes.filter(n=>n.parent==='choice').map(n=>n.title),['考研后会遇到什么？','工作后会遇到什么？']);
 const partial=knowledgeMapModel(catalog.filter(x=>x.id!=='graduate-or-work'));
 assert.ok(!partial.edges.some(edge=>edge.from==='choice'||edge.to==='choice'||edge.from==='work'));
});

test('the first exploration opens the original demo search route',()=>{
 const home=readFileSync(new URL('../src/views/journeyView.js',import.meta.url),'utf8');
 assert.match(home,/href="#\/ask">我有想问的具体问题/);
 assert.match(home,/data-home-wisdom/);
});
