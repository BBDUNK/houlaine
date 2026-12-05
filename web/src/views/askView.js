import { esc, sourceLink } from './common.js';
import { branchLink } from '../router.js';
import { stepControls } from './stepControls.js';
import { galaxyRow } from './compactReader.js';
import { sourceRef } from '../../../shared/ask-schema.mjs';
import { renderCharacter } from '../kanshanMotion.js';
import { followUpReaderLink, followUpTopic, zhihuAskUrl } from '../askFlight.js';

const examples=['二手手机怎么验机？','买完相机，下一个问题是怎么收音？','出租屋的家电买新的还是二手？'];
function resultView(state) {
 if(state.phase==='loading')return '<p class="ask-status" role="status">正在检索知乎真实回答，并核对能接出的下一问…</p>';
 if(state.phase==='created')return `<p class="ask-privacy">${state.persisted?'已加入你的私有样本库，不会公开你的提问。':'本次会话可读，不会公开你的提问。'}</p>`;
 if(state.phase==='sources'){
   const links=(state.sources??[]).flatMap(row=>{const ref=sourceRef(row?.url);return ref?[`<li>${sourceLink(ref.url,row.title)}${row.excerpt?`<p>原帖短摘：${esc(row.excerpt)}</p>`:''}</li>`]:[]});
   const details={
    'analysis-deferred':'已找到知乎原帖，正在核对起点、终点和能否接续。你可以先阅读原帖。',
    'visited-only':'这次只找到已经读过的问题。换一个具体问法，可以继续往前找。',
    'search-budget':'还不能确认是否有合适的原答，试着缩短问题再查一次。',
    'model-quota':'找到了原帖，但 AI 整理额度暂不可用，可以先看来源。',
    'search-inconclusive':'这次没有核对到足够贴合的回答。可以换一个问法重试。'
   };
   return `<section class="ask-results" role="status"><h2>${links.length?'先看可核实的原帖':'暂时接不上这个问题'}</h2><p>${details[state.reason]??'本次没有取得足够材料生成可靠的下一站，保留可核实的出处。'}</p>${links.length?`<ul class="ask-sources">${links.join('')}</ul>`:''}</section>`;
 }
 if(state.phase==='not_found')return `<section class="ask-results">
   <h2>本次没有搜到符合的问题和回答</h2>
   <p>可到知乎登录，在首页点「提问」。知途不会替你发布。</p>
   <div class="button-row"><a class="primary" data-action="ask-open-zhihu" href="${zhihuAskUrl}" target="_top" rel="noreferrer">去知乎提问</a>
   <button class="secondary" type="button" data-action="ask-copy">复制我的问题</button></div></section>`;
 if(state.phase==='cancelled')return '<p class="ask-status" role="status">已停止等待，输入仍在这里。你可以修改问题再试。</p>'+ (state.sources?.length?resultView({phase:'sources',sources:state.sources}):'');
 if(state.phase==='error')return `<p class="ask-status" role="alert">${esc(state.error??'暂时无法查询知乎，请稍后再试。')}</p>${state.sources?.length?resultView({phase:'sources',sources:state.sources}):''}`;
 return '';
}
export function askView(state, {nav,samples=[],catalog=[],carry=null,selections={},returnHref}={}) {
 const context=followUpTopic(catalog,state.about,state.topic);
 const topic=state.phase==='local'?state.items?.[0]:state.phase==='created'?state.sample:state.phase==='idle'&&!state.live?context:null;
 const destination=(state.phase==='created'?state.resultHref:null)??followUpReaderLink(topic,context?.id===topic?.id?state.fromBranch:null);
 const caption=state.phase==='local'?'已有精选或已检索回答':state.phase==='created'?(state.unverifiedTransition?'找到知乎来源 · 尚未验证处境接续':'已找到知乎回答'):'可直接追问';

 return `<section class="ask-page">
   ${stepControls(nav,returnHref??'#/')}
   <section class="ask-panel surface" aria-labelledby="ask-heading">
    <header class="page-head ask-scene-heading"><div><h1 id="ask-heading">${carry?'跟着这个结局继续问':'从知乎回答开始探索'}</h1>
    <p>${carry?'这次会避开已读过的问题。':'先找已有、可核实的知乎内容；不够再实时查找。'}</p></div><div data-motion-character>${renderCharacter(selections,state.phase==='loading'?'search':state.phase==='error'?'error':'idle')}</div></header>
    ${carry?`<aside class="exploration-carry"><strong>接过来的处境</strong><p>${esc(carry.state.end)}</p>${sourceLink(carry.origin.person.url,'看上一篇原帖')}</aside>`:''}
    <form id="ask-form">
      <label for="ask-question">你想问什么？</label>
      <textarea id="ask-question" name="question" rows="3" maxlength="160" required placeholder="例如：买二手手机，见面验机要检查什么？">${esc(state.input??'')}</textarea>
      ${destination?`<div class="ask-context-choice"><span id="ask-galaxy-caption">${caption}</span><ul class="compact-galaxies" aria-labelledby="ask-galaxy-caption">${state.resultHref?`<li><a class="compact-galaxy" data-live-ready href="${esc(destination)}">${esc(topic.title)}<span aria-hidden="true"> ›</span></a></li>`:galaxyRow({title:topic.title,href:destination})}</ul>${state.phase==='local'?'<button class="text-button ask-other-search" type="button" data-action="ask-expand-search">不是这题？继续查知乎</button>':''}</div>`:''}
      <p class="ask-privacy">搜索内容会发给知乎，请勿输入手机号、住址等个人信息。</p>
      <button id="ask-submit" class="primary" type="submit"${(state.phase==='loading'||state.analyzing)?' disabled aria-busy="true"':state.retrySeconds>0?' disabled':''}>${(state.phase==='loading'||state.analyzing)?'正在查找…':state.retrySeconds>0?'等 '+state.retrySeconds+' 秒再查':'查找回答'}</button>
      ${state.phase==='loading'||state.analyzing?'<button class="secondary" type="button" data-action="ask-cancel">停止等待</button>':''}
    </form>
    ${state.phase==='idle'&&!state.about? `<div class="ask-examples" aria-label="示例问题">${examples.map(q=>`<button type="button" class="secondary" data-action="ask-example" data-value="${esc(q)}">${esc(q)}</button>`).join('')}</div>`:''}
    <div id="ask-result" tabindex="-1">${resultView(state)}</div>
    ${carry?`<div class="button-row ask-after-actions">${returnHref?`<a class="text-button" href="${esc(returnHref)}">回到刚才的回答</a>`:''}<a class="text-button exploration-report-link" href="#/report">生成探索报告</a></div>`:''}
   </section>
   ${!state.live&&!state.about&&samples.some(item=>item.id!==topic?.id)?`<section class="ask-saved" aria-label="我新增的问题"><h2>我新增的问题</h2><ul class="compact-galaxies">${samples.filter(item=>item.id!==topic?.id).map(item=>galaxyRow({title:item.title,href:branchLink(item)})).join('')}</ul></section>`:''}
 </section>`;
}
