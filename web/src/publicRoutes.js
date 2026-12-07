import {branchLink,parseHash,readingLink} from './router.js';
import {compareJourneys} from './comparison.js';
import {galaxyPlanets} from './galaxy.js';
import {networkContext} from './network.js';

const filterGenders=new Set(['woman','man','undisclosed']);
const withoutTrailingSlash = path => path === '#/' ? path : path.replace(/\/+$/u,'');

// This part must run before choosing the reader shell, including on browser Back.
export function entryHash(hash) {
 if (!hash || hash==='#') return '#/';
 const [path,...query]=hash.split('?');
 const normal=withoutTrailingSlash(path);
 const params=new URLSearchParams(query.join('?'));
 if (/^#\/dot(?:\/|$)/u.test(normal)) return '#/';
 if (/^#\/custom(?:\/|$)/u.test(normal)) {
  const next=new URLSearchParams();
  for (const name of ['about','topic','branch']) {
   const value=params.get(name)?.trim();
   if(value) next.set(name,value.slice(0,160));
  }
  return '#/ask'+(next.size?'?'+next:'');
 }
 if (normal==='#/journey/recommendations') return '#/journey';
 if (normal==='') return '#/';
 const candidate=normal+(query.length?'?'+query.join('?'):'');
 const route=parseHash(candidate);
 if (route.page==='network') {
  const ctx=networkContext(route);
  if(ctx) return ctx.href+(route.next&&ctx.person?'/next':'');
  if(route.person && networkContext({id:route.id})) return '#/network/'+route.id;
 }
 return candidate;
}

function branchFor(item,id,person,gender) {
 return item.branches.find(branch=>branch.id===id)
  ?? (person ? item.branches.find(branch=>galaxyPlanets(branch,gender).some(row=>row.id===person)) : null);
}

function currentReader(item, branch, person, stage, gender, after = false) {
 if (!branch) return branchLink(item);
 if (item.format==='story') {
  const reader=branch.narrators.find(n=>n.id===person);
  const scene=reader?.scenes.find(s=>String(s.stage)===stage);
  const href=readingLink(item,branch,reader,scene);
  return after&&reader ? href+(href.includes('?')?'&':'?')+'after=1' : href;
 }
 const requestedFilter=filterGenders.has(gender)?gender:'';
 const people=galaxyPlanets(branch,requestedFilter);
 const author=galaxyPlanets(branch).find(row=>row.id===person)?.id;
 const filter=people.length && (!author || people.some(row=>row.id===author)) ? requestedFilter : '';
 const href=branchLink(item,branch.id,filter,author);
 return after&&author ? href+(href.includes('?')?'&':'?')+'after=1' : href;
}

// Resolve discontinued routes after the shipped catalog has loaded. In a
// comparison, preserve a selected lane, author and stage where they still exist.
export function canonicalPublicHash(hash,catalog) {
 const entry=entryHash(hash);
 const route=parseHash(entry);
 const historical=/^#\/(?:compare|orbit|q)(?:\/|\?|$)/u.test(entry);
 if (!historical) return entry;
 const item=catalog.find(q=>q.id===route.id);
 if(!item) return '#/plaza';
 if(route.page==='compare') {
  const params=route.people;
  const selected=item.branches.find(b=>b.id===params.get('_route'))
   ?? item.branches.find(b=>params.has(b.id));
  if(!selected) return branchLink(item);
  if(item.format!=='story' || !selected.narrators.length) {
   return currentReader(item,selected,params.get(selected.id),null,null);
  }
  const defaultLane=compareJourneys({...item,routes:item.branches},params);
  const lane=defaultLane.allLanes.find(row=>row.route===selected);
  const explicitStage=params.get('_stage');
  const stageIndex=/^\d+$/u.test(explicitStage??'')?Number(explicitStage):-1;
  const stage=defaultLane.stages[stageIndex];
  const sceneKey=stage?.outcome?lane?.outcome:stage?.key;
  return currentReader(item,selected,lane?.narrator?.id,String(sceneKey??''),null);
 }
 const branch=branchFor(item,route.branch,route.person,filterGenders.has(route.gender)?route.gender:null);
 return currentReader(item,branch,route.person,route.stage,route.gender,route.after);
}

export function migratePublicTrail(stops,cursor,catalog) {
 let trailCursor=cursor;
 const migrated=stops.map(stop=>{
  let href=canonicalPublicHash(stop.href,catalog);
  if (stop.kind==='galaxy' && /^#\/(?:compare|orbit)(?:\/|$)/u.test(stop.href) && parseHash(href).person) {
   const id=parseHash(href).id;
   const item=catalog.find(row=>row.id===id);
   if(item) href=branchLink(item);
  }
  // Leave non-content stops, titles, colours and IDs alone. Content validation
  // at startup handles genuinely missing items without clearing other stops.
  if (href==='#/plaza'||href==='#/ask'||href==='#/') return stop;
  if (stop.href===cursor) trailCursor=href;
  return href===stop.href?stop:{...stop,href};
 });
 return {stops:migrated,trailCursor};
}
