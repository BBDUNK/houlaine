import { categories, genders } from '../discovery.js';
import { branchLink } from '../router.js';
import { esc, sourceLink } from './common.js';
import { authorCards, galaxyRow } from './compactReader.js';
import { stepControls } from './stepControls.js';
import { followUpLink } from '../askFlight.js';
import { stateFor } from '../answerStates.js';
import { attachCarry, carryFor, continuationLink } from '../exploration.js';
import { continuationView, whyThisFollows } from './explorationView.js';
import { eligibleBranches, galaxyPlanets } from '../galaxy.js';
import {galaxyChoice,readerHeading,readerTrail} from './galaxyScene.js';

export function discoveryCard(item, gender = '', stats) {
  const branches = eligibleBranches(item, gender);
  const story = item.format === 'story';
  const people = branches.reduce((sum, branch) => sum + galaxyPlanets(branch, gender).length, 0);
  const href = branchLink(item, undefined, gender);
  const multi = branches.length >= 3;
  return `<article class="topic-card surface${multi ? ' topic-card--multi' : ''}">
    <a class="topic-card-link" href="${esc(href)}">
      <div class="topic-card-meta">
        <span>${categories[item.category]}${item.readingMode?'':' · '+branches.length+' 种选择'}</span>
        <span>${story ? people + ' 位答主' : people + ' 篇知乎内容'}${stats?.knownVotes ? ' · ' + new Intl.NumberFormat('zh-CN').format(stats.totalVotes) + ' 已核实赞同' : ''}</span>
      </div>
      <h3>${esc(item.title)}</h3>
      <p>${esc(item.premise)}</p>
      <span class="topic-card-action">查看题目 <span aria-hidden="true">→</span></span>
    </a>
  </article>`;
}

export function answersView(item, branchId, personId, gender, options = {}) {
  if(item.readingMode && !branchId)branchId=item.branches[0]?.id;
  const selectedGender = Object.hasOwn(genders, gender) ? gender : '';
  const branches = item.isHot ? item.branches : eligibleBranches(item, selectedGender);
  const galaxy = branches.find(branch => branch.id === branchId);
  const people = galaxy ? galaxyPlanets(galaxy, selectedGender).map(planet=>({...planet.person,id:planet.id})) : [];
  const tones = ['blue','jade','amber','violet'];
  const previousGalaxyHref = item.readingMode ? '#/plaza' : branchLink(item,undefined,selectedGender);
  const linksFor=person=>{
    const links=[...(person?.next??[]).map(to=>({to})),...(item.links??[])];
    const seen=new Set((options.visited??[]).filter(id=>id!==item.id));
    return links.flatMap(link=>{
      const destination=options.catalog?.find(row=>row.id===link.to && row.id!==item.id);
      if(!destination||seen.has(destination.id))return [];
      seen.add(destination.id);
      return [{destination,reason:link.reason}];
    }).slice(0,3);
  };
  const live=item.isPrivateImport===true;
  const indexed=options.dynamic===true;
  const inheritedContext=carryFor(options.catalog??[],item,options.via,options.from,personId);
  const inherited=whyThisFollows(inheritedContext);
  const preserve=href=>inheritedContext?attachCarry(href,options.via,options.from):href;
  const after = options.after && people.find(person=>person.id===personId);
  if((live||indexed) && after){
    return continuationView(item,galaxy,after,stateFor(after,item,galaxy),{...options,
      readerHref:preserve(branchLink(item,galaxy.id,selectedGender,after.id)),backHref:preserve(branchLink(item,galaxy.id,selectedGender))});
  }

  if (after) {
    const links=linksFor(after);
    return `<section class="compact-topic compact-chooser">
      ${stepControls(options.nav,branchLink(item,galaxy.id,selectedGender,after.id))}
      <header class="page-head"><h1>接下来想看什么？</h1></header>
      ${links.length ? `<section class="compact-related" aria-label="选择下一站">
        <ul class="compact-bridge-list">${links.map(({destination,reason},i)=>`<li><ul class="compact-galaxies">${galaxyRow({
          title:destination.title,href:branchLink(destination),tone:tones[i%4]
        })}</ul>${reason?`<p class="compact-next-context">${esc(reason)}</p>`:''}</li>`).join('')}</ul>
      </section>` : ''}
      <div class="compact-return button-row">
        <a class="secondary" href="${esc(branchLink(item,galaxy.id,selectedGender))}">返回上一个问题</a>
        <a class="secondary" href="${esc(followUpLink(item.title,item.id,galaxy.id))}">我想自己追问</a>
      </div>
    </section>`;
  }
  if(!galaxy&&!item.isHot)return galaxyChoice(item,branches,{nav:options.nav,gender:selectedGender,selections:options.selections});
  const nextHref = person => {
    if(indexed||live ? !stateFor(person,item,galaxy)?.end : !linksFor(person).length)return undefined;
    const link = preserve(branchLink(item,galaxy.id,selectedGender,person.id));
    return link + (link.includes('?') ? '&' : '?') + 'after=1';
  };
  return `<section class="compact-topic compact-reader scene-reader">
    <div class="crumb">${item.readingMode ? stepControls(options.nav,'#/plaza') : galaxy ? `<a href="${esc(branchLink(item,undefined,selectedGender))}" class="back">返回路线</a>` : stepControls(options.nav)}</div>
    ${readerHeading(item,galaxy,options)}
    ${inherited}
    ${indexed||live?`<p class="exploration-live-tag">${live?'来自知乎实时检索':'已有精选 · 来自真实知乎来源'}${live&&item.fetchedAt?' · '+esc(item.fetchedAt.slice(0,10)):''}</p>`:''}
    <div class="scene-reader-columns"><div class="scene-reader-main">
    ${galaxy && people.length ? authorCards(people,{expandedStates:live,stateForPerson:indexed?person=>stateFor(person,item,galaxy):null,topicTitle:item.title,open:personId,editorial:true,readingMode:item.readingMode,nextHref,followupHref:person=>indexed||live?continuationLink(item,person,galaxy.id):followUpLink(item.title,item.id,galaxy.id), galaxyHref:preserve(branchLink(item,galaxy.id,selectedGender)), previousGalaxyHref:item.readingMode?undefined:previousGalaxyHref,
        planetHref:person=>preserve(branchLink(item,galaxy.id,selectedGender,person.id))})
      : item.isHot ? `<p>暂未收录可核实的同题回答。</p>${sourceLink(item.sourceUrl,'查看知乎原题')}`
      : galaxy ? '<p>暂无符合筛选的答主。</p>'
        : `<ul class="compact-galaxies" aria-label="选择路线">${branches.map((g,i)=>galaxyRow({
           title:g.name,href:branchLink(item,g.id,selectedGender),tone:tones[i%4]
         })).join('')}</ul>`}
     ${indexed||live?'<a class="secondary exploration-report-link" href="#/report">生成探索报告</a>':''}
     </div>${readerTrail(options.trail,options.trailCursor,item)}</div>
  </section>`;
}