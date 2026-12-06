import {sourceRef} from '../../shared/ask-schema.mjs';
import {atlasOf} from './atlasJourney.js';
import {galaxyPlanets} from './galaxy.js';
import {recommendedQuestions} from './relatedQuestions.js';
import {branchLink,parseHash} from './router.js';

export const homeTopics=[
 {id:'study-domestic-vs-abroad',branch:'study-domestic',label:'人生选择',title:'如果考上研究生，读下去会遇到什么？'},
 {id:'sample-storage',label:'科技探索',title:'照片越来越多，存网盘还是上 NAS？'},
 {id:'sample-used-phone',label:'消费与生活',title:'二手手机买回来后，怎么验机？'},
 {id:'high-school-love',branch:'date-in-school',label:'情感关系',title:'和高中喜欢的人在一起，后来呢？'},
];

const trailPlan=[
 {id:'sample-used-phone',name:'二手手机验机',authorId:'2061399008833188688'},
 {id:'sample-battery',name:'换电池还是换机'},
 {id:'sample-phone-transfer',name:'换机后迁移数据'},
];

function firstSource(item,routeId,authorId) {
 for(const branch of (item?.branches??item?.routes??[])){
  if(routeId&&routeId!==branch.id)continue;
  const people=galaxyPlanets(branch).filter(({person})=>sourceRef(person.sourceUrl??person.url)?.id);
  const planet=people.find(p=>p.id===authorId)??people[0];
  if(planet)return {item,branch,planet};
 }
 return null;
}

export function homeDestinations(catalog){
 return homeTopics.flatMap(topic=>{
  const source=firstSource(catalog.find(q=>q.id===topic.id),topic.branch);
  return source ? [{...topic,href:branchLink(source.item,source.branch.id)}] : [];
 });
}

export function homeExploration(catalog){
 const origin=trailPlan[0];
 const first=firstSource(catalog.find(q=>q.id===origin.id),undefined,origin.authorId);
 if(!first)return null;
 const entry=branchLink(first.item,first.branch.id,'',first.planet.id);
 const trail=[{...trailPlan[0],...first}];
 for(const step of trailPlan.slice(1)){
  const now=trail.at(-1);
  const next=recommendedQuestions(now.item,now.planet.person,now.branch,catalog,trail.map(q=>q.id))
   .find(q=>parseHash(q.href).id===step.id);
  if(!next)break;
  const source=firstSource(catalog.find(q=>q.id===step.id),parseHash(next.href).branch);
  if(!source)break;
  trail.push({...step,...source,reason:next.reason});
 }
 const nodes=trail.flatMap(({id,item,branch,planet})=>[
  {id,title:item.title,kind:'galaxy',href:branchLink(item,branch.id)},
  {id,title:planet.person.author,kind:'planet',href:branchLink(item,branch.id,'',planet.id)},
 ]);
 return {entry,trail,atlas:atlasOf(null,nodes)};
}
