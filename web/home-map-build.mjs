import {readFileSync} from 'node:fs';
import {buildDemoCatalog} from './src/demoCatalog.js';
import {knowledgeMapModel} from './src/views/knowledgeWebView.js';

export function buildHomeMap() {
 const load=name=>JSON.parse(readFileSync(new URL('./public/data/'+name+'.json',import.meta.url),'utf-8'));
 const {catalog}=buildDemoCatalog({
  world:load('worldlines'),answers:load('answer-collections'),edition:load('zhihu-edition'),
  samples:load('knowledge-samples'),archive:load('explore-archive'),relationships:load('relationship-exploration')
 });
 return knowledgeMapModel(catalog);
}
