import {stateFor} from '../answerStates.js';
import {attachCarry,carryFor,continuationLink} from '../exploration.js';
import {continuationView,whyThisFollows} from './explorationView.js';
import { esc } from './common.js';
import { reading } from '../store.js';
import { branchLink, questionLink, nextReadingLink, readingLink } from '../router.js';
import { authorCards, galaxyRow, wholeStory } from './compactReader.js';
import { followUpLink } from '../askFlight.js';
import { stepControls } from './stepControls.js';
import {readerHeading,readerTrail} from './galaxyScene.js';

// Hand-reviewed links from an available answer's recorded outcome to another question.
// Unreviewed answers intentionally don't produce a recommendation.
const bridges = {
  'grad-four-paths': {
    'canxue-pdd': [{ id:'bigtech-vs-civil-service', title:'从大厂进入体制，工作和生活变成了什么样？',
      reason:'他离开大厂、考进体制。可以对照其他人换轨后的经历。' }],
    'jiuyao-sz': [{ id:'shenzhen-network', title:'在深圳工作几年后，留下还是回老家？',
      reason:'他留在深圳做开发，租住宝安、通勤到南山。可以接着看在深圳工作多年后，其他人为什么留下或离开。' }],
  },
};
export function verifiedNextQuestions(q, narrator, available) {
  return (bridges[q.id]?.[narrator?.id] ?? []).filter(item =>
    item.id === 'shenzhen-network' || available?.some(topic=>topic.id===item.id)
  ).map(item=>({...item,href:item.id==='shenzhen-network'?'#/network/shenzhen':questionLink(item.id)}));
}
export function worldlineView(q, state, options = {}) {
  const { route } = reading(q,state);
  const after = options.after && route.narrators.find(p=>p.id===options.after);
  const backLabel = '回「' + route.name + '」换答主';
  const root = branchLink(q, route.id);
  const goBack = options.custom ? '<button class="secondary" type="button" data-action="reader-return">回这一组换答主</button>'
    : `<a class="secondary" href="${esc(root)}">${esc(backLabel)}</a>`;
  const carry=options.dynamic?carryFor(options.catalog,q,options.via,options.from,options.person):null;
  const preserve=href=>carry?attachCarry(href,options.via,options.from):href;
  if(after&&options.dynamic){
    return continuationView(q,route,after,stateFor(after,q,route),{...options,
     readerHref:preserve(readingLink(q,route,after)),backHref:preserve(root)});
  }
  if (after) {
    const choices = verifiedNextQuestions(q,after,options.questions);
    const explanation = choices[0]?.reason ?? wholeStory(after).paragraphs.at(-1);
    return `<section class="compact-topic compact-chooser">
      ${options.custom ? '' : stepControls(options.nav,readingLink(q,route,after))}
      <header class="page-head"><h1>接下来想看什么？</h1></header>
      ${explanation ? `<p class="compact-context">${esc(explanation)}</p>` : ''}
      ${choices.length ? `<ul class="compact-galaxies" aria-label="新的问题">${choices.map(item=>galaxyRow(item)).join('')}</ul>`
        : '<p class="compact-no-next">暂时没有能接上的下一站。</p>'}
      <div class="compact-return button-row">${goBack}<a class="secondary" href="${esc(followUpLink(q.title,q.id,route.id))}">我想自己追问</a></div>
    </section>`;
  }
  return `<section class="compact-topic compact-reader scene-reader">
    <div class="crumb">${options.custom
      ? '<button class="back" type="button" data-action="choose-again">返回路线</button>'
      : `<a class="back" href="${esc(questionLink(q.id))}">返回路线</a>`}</div>
    ${readerHeading(q,route,options)}
    ${whyThisFollows(carry)}
    ${options.dynamic?'<p class="exploration-live-tag">已有精选 · 来自真实知乎来源</p>':''}
    <div class="scene-reader-columns"><div class="scene-reader-main">
    ${authorCards(route.narrators,{stateForPerson:options.dynamic?person=>stateFor(person,q,route):null,topicTitle:q.title,open:options.person,
      nextHref:options.custom?null:person=>options.dynamic&&!stateFor(person,q,route)?.end?undefined:preserve(nextReadingLink(q,route,person)),
      followupHref:options.dynamic?person=>continuationLink(q,person,route.id):null,
      galaxyHref:options.custom?null:preserve(root), previousGalaxyHref:options.custom?null:questionLink(q.id), planetHref:options.custom?null:person=>preserve(readingLink(q,route,person)),
      backAction:options.custom?'choose-again':null, nextAction:options.custom?'reader-next':null})}
    ${options.dynamic?'<a class="secondary exploration-report-link" href="#/report">生成探索报告</a>':''}
    </div>${readerTrail(options.trail,options.trailCursor,q)}</div>
  </section>`;
}
