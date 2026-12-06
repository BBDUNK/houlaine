import {sourceRef} from '../../shared/ask-schema.mjs';
import {galaxyPlanets} from './galaxy.js';
import {branchLink} from './router.js';

export function readableTopic(catalog,id,routeId,authorId) {
 const item=catalog.find(q=>q.id===id);
 const branches=(item?.branches??item?.routes??[]).filter(branch=>!routeId||routeId===branch.id);
 const rooms=branches.flatMap(branch=>galaxyPlanets(branch).filter(({person})=>sourceRef(person.sourceUrl??person.url)?.id)
  .map(planet=>({branch,planet})));
 const choice=rooms.find(row=>row.planet.id===authorId)??rooms[0];
 if(!choice)return null;
 return branchLink(item,routeId??(authorId?choice.branch.id:undefined),'',authorId?choice.planet.id:undefined);
}

export const homeLaunch=catalog=>readableTopic(catalog,'sample-used-phone','discussion','2061399008833188688');
