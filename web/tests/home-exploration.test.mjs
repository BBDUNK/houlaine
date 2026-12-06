import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {homeLaunch} from '../src/homeExploration.js';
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

test('four question nodes and eight follow-ups all link to source-backed answers',()=>{
 const graph=knowledgeMapModel(catalog);
 assert.equal(graph.nodes.filter(n=>n.kind==='root').length,4);
 assert.equal(graph.nodes.filter(n=>n.kind==='leaf').length,8);
 assert.equal(graph.edges.filter(n=>n.kind==='start').length,4);
 assert.equal(graph.edges.filter(n=>n.kind==='follow').length,8);
 assert.equal(graph.edges.filter(n=>n.kind==='related').length,8);
 for(const node of graph.nodes){
  const route=parseHash(node.href),topic=catalog.find(x=>x.id===route.id);
  assert.ok(topic);
  assert.ok(topic.branches.filter(x=>!route.branch||route.branch===x.id).some(b=>(b.answers??b.narrators).some(person=>sourceRef(person.url??person.sourceUrl)?.id)));
 }
 assert.deepEqual(graph.nodes.filter(n=>n.parent==='choice').map(n=>n.title),['考研后会遇到什么？','工作后会遇到什么？']);
 const partial=knowledgeMapModel(catalog.filter(x=>x.id!=='graduate-or-work'));
 assert.ok(!partial.edges.some(edge=>edge.from==='choice'||edge.to==='choice'||edge.from==='work'));
});

test('first trip starts with the previously verified Zhihu answer',()=>{
 assert.equal(parseHash(homeLaunch(catalog)).person,'2061399008833188688');
 assert.equal(homeLaunch(catalog.filter(x=>x.id!=='sample-used-phone')),null);
});
