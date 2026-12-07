import {atlasActions} from './views/atlasView.js';
import {answerLead,answerReader,voteLabel} from './answerReader.js';
import { productName } from './brand.js';
import { bridgeCopy, current, getGalaxy, sortPeople, sourceUrl, vote } from './dot-route.js';
import { experienceNextLabel, galaxyRow, nextQuestionRows } from './views/compactReader.js';
import { stepControls } from './views/stepControls.js';
import {networkJumpReason} from './network.js';
import {galaxyIcon, planetIcon} from './views/spaceIcons.js';

const esc = (s = '') => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const shortNames = { shenzhen: '深圳去留', housing: '住房', schooling: '上学', commute: '通勤' };

export function renderDot(state, snapshot = {}, showIntegratedRail = false, nav, activeSection = 'journey', additional = undefined) {
  const { stop, context } = current(state);
  const { galaxy, person } = context;
  const trail = showIntegratedRail || state.stops.length < 2 ? '' : '<nav class="dot-trail" aria-label="走过的问题">' + state.stops.map((s, i) => {
    const label = esc(shortNames[s.galaxy] || getGalaxy(s.galaxy).galaxy.title);
    return i < state.stops.length - 1 ? `<button type="button" data-action="back" data-value="${i}">${label}</button><span aria-hidden="true">›</span>`
      : `<span aria-current="step">${label}</span>`;
  }).join('') + '</nav>';
  const sections=[['journey','#/','我的旅途'],['plaza','#/plaza','知识广场'],['random','#/random','随机旅途']];
  const navigation=`<nav class="dot-global-nav" aria-label="主导航">${sections.map(([id,href,label])=>`<a href="${href}"${activeSection===id?' aria-current="page"':''}>${label}</a>`).join('')}</nav>`;
  const shell = (body) => `<div class="dot-wrap"><header class="dot-header"><a class="dot-brand" href="#/" aria-label="${esc(productName)}，返回首页"><img src="${import.meta.env?.BASE_URL ?? './'}zhitu-mark.png" alt="" width="32" height="32">${esc(productName)}</a>${navigation}${trail}</header><main id="main" class="dot-main" tabindex="-1">${body}</main></div>`;
  if (stop.showNext && person) {
    const options = context.following.filter(g => !state.stops.some(s => s.galaxy === g.id));
    return shell(`<section class="dot-choice" aria-labelledby="dot-question">
      ${stepControls(nav, context.href)}
      <h1 class="dot-question" id="dot-question" tabindex="-1">接下来想看什么？</h1>
      <p class="dot-bridge">${esc(options.length ? (bridgeCopy[person.id] ?? person.end.text) : person.end.text)}</p>
      ${options.length ? `<ul class="dot-destinations" aria-label="新的问题">${options.map(g => galaxyRow({title:g.title,tone:g.tone,action:'advance',value:g.id,pilot:true,reason:networkJumpReason(person,g)})).join('')}</ul>`
        : ''}
      ${additional?.length ? nextQuestionRows(additional) : additional===null ? '<p class="dot-no-path" role="status">正在查找可继续探索的问题…</p>' : !options.length ? '<p class="dot-no-path">暂时没有能接上的下一站。</p>' : ''}
      ${atlasActions()}
    </section>`);
  }
  const title = state.active
    ? `<h1 class="dot-question" id="dot-question" tabindex="-1">${galaxyIcon(galaxy.tone)}<span>${esc(galaxy.title)}</span></h1>`
    : `<h1 class="dot-question" id="dot-question" tabindex="-1"><button class="dot-entry" type="button" data-action="enter" aria-expanded="false" aria-controls="dot-answers">${galaxyIcon(galaxy.tone)}<span>${esc(galaxy.title)}</span><span class="dot-chevron" aria-hidden="true">›</span></button></h1>`;
  const answers = state.active ? sortPeople(galaxy.people, snapshot).map(item => {
    const open = item.id === person?.id;
    const count = vote(item, snapshot);
    const url = sourceUrl(item.source);
    const preview = answerLead(item.story,item.start || '此条暂无可显示的正文。');
    const storyId = 'dot-story-' + esc(item.id);
    const buttonId = 'dot-answer-' + esc(item.id);
    const detail = open ? `<div id="${storyId}" class="dot-story" role="region" aria-labelledby="${buttonId}">
      ${answerReader({url,hint:galaxy.title,author:item.author,count,guide:item.story,guideLabel:'AI 整理 · 非答主全文'})}
      <div class="dot-story-actions"><button class="dot-back reader-back" type="button" data-action="previous-galaxy">返回上一个问题</button><button class="dot-primary reader-primary" type="button" data-action="reveal">${experienceNextLabel}</button></div>
    </div>` : `<div id="${storyId}" hidden></div>`;
    return `<li class="dot-answer${open ? ' is-open' : ''}"><button id="${buttonId}" class="dot-card-button" type="button" data-action="pick" data-value="${esc(item.id)}" aria-expanded="${open}" aria-controls="${storyId}">
      ${planetIcon(item.id,galaxy.tone)}<span class="dot-card-text"><strong>${esc(item.title)}</strong><span class="dot-meta">${esc(item.author)} · <span class="answer-vote-label">${voteLabel(count)}</span></span>${open ? '' : `<span class="answer-card-preview">${esc(preview)}</span>`}</span><span class="dot-card-mark" aria-hidden="true">${open ? '收起' : '展开'}</span>
    </button>${detail}</li>`;
  }).join('') : '';
  return shell(`${title}<ul id="dot-answers" class="dot-answers" aria-label="答主回答"${state.active ? '' : ' hidden'}>${answers}</ul>`);
}