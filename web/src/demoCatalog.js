import {forReading} from './store.js';
import {makeCatalog} from './discovery.js';
import {asExploreCollections} from '../../shared/explore-sources.mjs';
import {hotGroups} from './zhihuEditions.js';

export function buildDemoCatalog({world={},answers={},hot={},edition={},samples={},archive={},archiveGuides={},relationships={}}={}) {
 const questions=(world.worldlines??[]).map(forReading);
 const fixedHot=hotGroups(hot,edition.hotAnswers);
 const catalog=makeCatalog(questions,[
  ...(answers.collections??[]),...(edition.collections??[]),...(samples.collections??[]),
  ...asExploreCollections(archive.groups,{guides:archiveGuides}),...(relationships.collections??[]),...fixedHot
 ]);
 return {questions,catalog,fixedHot,hot};
}

export async function loadPublicData(name, base = import.meta.env?.BASE_URL ?? './') {
 const response = await fetch(base + 'data/' + name + '.json');
 if (!response.ok) throw new Error(name);
 return response.json();
}

export function fetchDemoCatalog({allowIncomplete=false,load=loadPublicData}={}) {
 const required=name=>allowIncomplete ? load(name).catch(()=>({})) : load(name);
 return Promise.all([
  required('worldlines'),required('answer-collections'),
  ...['hot-snapshot','zhihu-edition','knowledge-samples','explore-archive','archive-reading-guides','relationship-exploration'].map(name=>load(name).catch(()=>({})))
 ]).then(([world,answers,hot,edition,samples,archive,archiveGuides,relationships])=>
  buildDemoCatalog({world,answers,hot,edition,samples,archive,archiveGuides,relationships}));
}
