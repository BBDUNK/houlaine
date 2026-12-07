import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildHomeMap} from '../home-map-build.mjs';
import {fetchDemoCatalog} from '../src/demoCatalog.js';
import {knowledgeMapModel} from '../src/views/knowledgeWebView.js';

test('the bundled homepage map matches the full data but carries no answer bodies',async()=>{
 const requested=[];
 const load=async name=>{
   requested.push(name);
   return JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url),'utf-8'));
 };
 const {catalog}=await fetchDemoCatalog({load});
 const projection=buildHomeMap();
 assert.equal(projection.nodes.length,12);
 assert.deepEqual(projection,knowledgeMapModel(catalog));
 assert.ok(JSON.stringify(projection).length<6500);
 assert.ok(!requested.includes('audit-sample'));
});
