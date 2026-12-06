import {atlasActions} from './atlasView.js';
import { esc } from './common.js';
import { reading } from '../store.js';
import { branchLink, questionLink, nextReadingLink, readingLink } from '../router.js';
import { authorCards, nextQuestionRows } from './compactReader.js';
import { recommendedQuestions } from '../relatedQuestions.js';
import { stepControls } from './stepControls.js';

// Hand-reviewed links from an available answer's recorded outcome to another question.
// Where no reviewed links exist, the chooser matches the recorded ending.
const bridges = {
  'grad-four-paths': {
    'canxue-pdd': [
      { id:'bigtech-vs-civil-service', branch:'enter-civil-service', title:'考上公务员后，工作和生活变成了什么样？',
        reason:'他离开大厂、考进体制。可以对照其他人换轨后的经历。' },
      { id:'post-cubicle-three', branch:'foreign-corp', title:'从大厂转去外企，日子会怎样变化？',
        reason:'他在考公前去过德资外企，这里可以对照另一个人转到德企后的日常。' },
    ],
    'eden-county': [
      { id:'career-freelance-entrepreneur', branch:'small-business', title:'开始做一门小生意，怎么判断有没有真实需求？',
        reason:'Eden 放下反复考学的执念，开始思考市场价值。下一篇可以看别人怎样在小生意里验证需求。' },
      { id:'public-or-company', branch:'leave', title:'从稳定岗位走向企业或创业，怎样积累市场需要的能力？',
        reason:'这一站看看其他原本在体制内的人，如何把积累带到市场上。' },
    ],
    'fangcunjian-20y': [
      { id:'public-or-company', branch:'public', title:'留在基层长期做一线工作，日常是什么样？',
        reason:'方寸间选择留在一线。这条路可以接着看其他基层工作者的日常。' },
    ],
    'jiuyao-sz': [{ id:'shenzhen-network', title:'在深圳工作几年后，留下还是回老家？',
      reason:'他留在深圳做开发，租住宝安、通勤到南山。可以接着看在深圳工作多年后，其他人为什么留下或离开。' }],
  },
};
export function verifiedNextQuestions(q, narrator, available) {
  return (bridges[q.id]?.[narrator?.id] ?? []).filter(item =>
    item.id === 'shenzhen-network' || available?.some(topic=>topic.id===item.id)
  ).map(item=>item.id==='shenzhen-network' ? {...item,href:'#/network/shenzhen'} : item);
}
export function worldlineView(q, state, options = {}) {
  const { route } = reading(q,state);
  const after = options.after && route.narrators.find(p=>p.id===options.after);
  const backLabel = '回「' + route.name + '」换答主';
  const root = branchLink(q, route.id);
  const goBack = options.custom ? '<button class="secondary" type="button" data-action="reader-return">回这一组换答主</button>'
    : `<a class="secondary" href="${esc(root)}">${esc(backLabel)}</a>`;
  if (after) {
    const choices = recommendedQuestions(q, after, route, options.catalog ?? options.questions, options.visited, verifiedNextQuestions(q, after, options.catalog ?? options.questions));
    return `<section class="compact-topic compact-chooser">
      ${options.custom ? '' : stepControls(options.nav,readingLink(q,route,after))}
      <header class="page-head"><h1>接下来想看什么？</h1></header>
      ${nextQuestionRows(choices)}
      ${atlasActions(options.custom?{action:'reader-return'}:{href:readingLink(q,route,after),extra:goBack})}
    </section>`;
  }
  return `<section class="compact-topic compact-reader">
    <div class="crumb">${options.custom
      ? '<button class="back" type="button" data-action="choose-again">返回路线</button>'
      : `<a class="back" href="${esc(questionLink(q.id))}">返回路线</a>`}</div>
    <header class="page-head"><h1>${esc(route.name)}</h1></header>
    ${authorCards(route.narrators,{topicTitle:q.title,open:options.person,nextHref:options.custom?null:person=>nextReadingLink(q,route,person),
      galaxyHref:options.custom?null:root, previousGalaxyHref:options.custom?null:questionLink(q.id), planetHref:options.custom?null:person=>readingLink(q,route,person),
      backAction:options.custom?'choose-again':null, nextAction:options.custom?'reader-next':null})}
  </section>`;
}
