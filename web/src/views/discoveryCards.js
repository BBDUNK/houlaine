import {atlasActions} from './atlasView.js';
import { categories, genders } from '../discovery.js';
import { branchLink } from '../router.js';
import { esc, sourceLink } from './common.js';
import { authorCards, experienceNextLabel, galaxyRow, nextQuestionRows } from './compactReader.js';
import { stepControls } from './stepControls.js';
import { recommendedQuestions } from '../relatedQuestions.js';
import { eligibleBranches, galaxyPlanets } from '../galaxy.js';

export function discoveryCard(item, stats, tags = []) {
  const branches = eligibleBranches(item);
  const story = item.format === 'story';
  const people = branches.reduce((sum, branch) => sum + galaxyPlanets(branch).length, 0);
  const href = branchLink(item);
  const multi = branches.length >= 3;
  return `<article class="topic-card surface${multi ? ' topic-card--multi' : ''}">
    <a class="topic-card-link" href="${esc(href)}">
      <div class="topic-card-meta">
        <span>${categories[item.category]}${item.readingMode?'':' · '+branches.length+' 种选择'}</span>
        <span>${story ? people + ' 位答主' : people + ' 篇知乎内容'}${stats?.knownVotes ? ' · ' + new Intl.NumberFormat('zh-CN').format(stats.totalVotes) + ' 已核实赞同' : ''}</span>
      </div>
      <h3>${esc(item.title)}</h3>
      <p>${esc(item.premise)}</p>
      ${tags.length ? '<ul class="plaza-card-tags" aria-label="情境标签">'+tags.map(tag=>'<li>'+esc(tag)+'</li>').join('')+'</ul>' : ''}
      <span class="topic-card-action">查看题目 <span aria-hidden="true">→</span></span>
    </a>
  </article>`;
}

const experienceCategories = new Set(['childhood', 'school', 'university', 'career', 'city', 'relationships', 'later']);

export function answersView(item, branchId, personId, gender, options = {}) {
  if(item.readingMode && !branchId)branchId=item.branches[0]?.id;
  const selectedGender = Object.hasOwn(genders, gender) ? gender : '';
  const branches = item.isHot ? item.branches : eligibleBranches(item, selectedGender);
  const galaxy = branches.find(branch => branch.id === branchId);
  const people = galaxy ? galaxyPlanets(galaxy, selectedGender).map(planet=>({...planet.person,id:planet.id})) : [];
  const tones = ['blue','jade','amber','violet'];
  const previousGalaxyHref = item.readingMode ? '#/plaza' : branchLink(item,undefined,selectedGender);
  const after = options.after && people.find(person=>person.id===personId);
  if (after) {
    const choices = recommendedQuestions(item, after, galaxy, options.catalog, options.visited);
    return `<section class="compact-topic compact-chooser">
      ${stepControls(options.nav,branchLink(item,galaxy.id,selectedGender,after.id))}
      <header class="page-head"><h1>接下来想看什么？</h1></header>
      ${nextQuestionRows(choices)}
      ${atlasActions()}
    </section>`;
  }
  const nextHref = person => {
    const link = branchLink(item,galaxy.id,selectedGender,person.id);
    return link + (link.includes('?') ? '&' : '?') + 'after=1';
  };
  return `<section class="compact-topic compact-reader">
    <div class="crumb">${item.readingMode ? stepControls(options.nav,'#/plaza') : galaxy ? `<a href="${esc(branchLink(item,undefined,selectedGender))}" class="back">返回路线</a>` : stepControls(options.nav)}</div>
    <header class="page-head"><h1>${esc(galaxy?.name ?? item.title)}</h1></header>
    ${galaxy && people.length ? authorCards(people,{topicTitle:item.title,open:personId,editorial:true,readingMode:item.readingMode,nextHref,
        nextLabel:experienceCategories.has(item.category) ? experienceNextLabel : undefined,galaxyHref:branchLink(item,galaxy.id,selectedGender), previousGalaxyHref:item.readingMode?undefined:previousGalaxyHref,
        planetHref:person=>branchLink(item,galaxy.id,selectedGender,person.id)})
      : item.isHot ? `<p>暂未收录可核实的同题回答。</p>${sourceLink(item.sourceUrl,'查看知乎原题')}`
      : galaxy ? '<p>暂无符合筛选的答主。</p>'
        : `<ul class="compact-galaxies" aria-label="选择路线">${branches.map((g,i)=>galaxyRow({
           title:g.name,href:branchLink(item,g.id,selectedGender),tone:tones[i%4]
         })).join('')}</ul>`}
  </section>`;
}