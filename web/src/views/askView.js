import { esc, sourceLink } from './common.js';
import { branchLink } from '../router.js';
import { stepControls } from './stepControls.js';
import { galaxyRow } from './compactReader.js';
import { sourceRef } from '../../../shared/ask-schema.mjs';
import { zhihuAskUrl } from '../askFlight.js';

const examples=['二手手机怎么验机？','买完相机，下一个问题是怎么收音？','出租屋的家电买新的还是二手？'];
function resultView(state) {
 if(state.phase==='loading')return '<p class="ask-status" role="status">站内没有找到足够接近的问题，正在查知乎原答并整理…</p>';
 if(state.phase==='local')return `<section class="ask-results" aria-label="知途已有问题">
   <h2>知途里已经有相近的问题</h2><ul class="compact-galaxies">${state.items.map(item=>galaxyRow({title:item.title,href:branchLink(item)})).join('')}</ul>
   <button class="secondary" type="button" data-action="ask-expand-search">都不够接近，继续查知乎</button></section>`;
 if(state.phase==='created')return `<section class="ask-results" aria-label="新的知乎样本">
   <h2>找到知乎原答，已整理成新样本</h2><ul class="compact-galaxies">${galaxyRow({title:state.sample.title,href:branchLink(state.sample)})}</ul>
   <p class="ask-privacy">${state.persisted?'已加入你的私有样本库，不会公开你的提问。':'已保存在当前浏览器，不会公开你的提问。'}</p></section>`;
 if(state.phase==='sources')return `<section class="ask-results"><h2>找到可能相关的知乎内容</h2><p>这次没有取得足够材料生成可靠导读，先保留可核实的出处。</p><ul class="ask-sources">${(state.sources??[]).flatMap(row=>{
  const ref=sourceRef(row?.url);return ref?[`<li>${sourceLink(ref.url,row.title)}</li>`]:[];
 }).join('')}</ul></section>`;
 if(state.phase==='not_found')return `<section class="ask-results">
   <h2>本次没有搜到符合的问题和回答</h2>
   <p>可到知乎登录，在首页点「提问」。知途不会替你发布。</p>
   <div class="button-row"><a class="primary" data-action="ask-open-zhihu" href="${zhihuAskUrl}" target="_top" rel="noreferrer">去知乎提问</a>
   <button class="secondary" type="button" data-action="ask-copy">复制我的问题</button>
   ${state.redirecting?'<button class="text-button" type="button" data-action="ask-stop-redirect">暂时留在知途</button>':''}</div>
   ${state.redirecting?'<p class="ask-privacy" role="status">即将打开知乎。</p>':''}</section>`;
 if(state.phase==='error')return `<p class="ask-status" role="alert">${esc(state.error??'暂时无法查询知乎，请稍后再试。')}</p>`;
 return '';
}
export function askView(state, {nav,samples=[]}={}) {
 return `<section class="ask-page">
   ${stepControls(nav,'#/')}
   <section class="ask-panel surface" aria-labelledby="ask-heading">
    <header class="page-head"><h1 id="ask-heading">我有想问的具体问题</h1>
    <p>先查知途已有的整理，没有合适的，再去知乎找原答。</p></header>
    <form id="ask-form">
      <label for="ask-question">你想问什么？</label>
      <textarea id="ask-question" name="question" rows="3" maxlength="160" required placeholder="例如：买二手手机，见面验机要检查什么？">${esc(state.input??'')}</textarea>
      ${state.about?`<div class="ask-context-choice"><span>沿用上一题</span><button class="secondary ask-context" type="button" data-action="ask-example" data-value="${esc(state.about)}">${esc(state.about)}</button></div>`: ''}
      <p class="ask-privacy">需要站外检索时，问题和必要的上一题标题会发给知乎。不要填写手机号、住址等个人信息。</p>
      <button class="primary" type="submit"${state.phase==='loading'?' disabled aria-busy="true"':''}>查找回答</button>
    </form>
    ${state.phase==='idle'? `<div class="ask-examples" aria-label="示例问题">${examples.map(q=>`<button type="button" class="secondary" data-action="ask-example" data-value="${esc(q)}">${esc(q)}</button>`).join('')}</div>`:''}
    <div id="ask-result" tabindex="-1">${resultView(state)}</div>
   </section>
   ${samples.length?`<section class="ask-saved" aria-label="我新增的问题"><h2>我新增的问题</h2><ul class="compact-galaxies">${samples.map(item=>galaxyRow({title:item.title,href:branchLink(item)})).join('')}</ul></section>`:''}
 </section>`;
}
