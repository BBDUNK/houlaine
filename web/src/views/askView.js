import { esc } from './common.js';
import { branchLink } from '../router.js';
import { stepControls } from './stepControls.js';
import { galaxyRow } from './compactReader.js';
import { sourceRef } from '../../../shared/ask-schema.mjs';
import { followUpReaderLink, followUpTopic } from '../askFlight.js';

const starterIds=['grad-four-paths','city-choice','sample-used-phone','rel-next-starting','high-school-love','work-vs-postgrad-retry'];
const tones=['blue','jade','amber','violet'];

export function isDemoSupported(item) {
 return Boolean(item?.id&&item.title&&!item.isHot&&!item.isPrivateImport&&item.branches?.some(branch=>
  (branch.narrators??branch.answers??[]).some(person=>sourceRef(person?.sourceUrl??person?.url)?.id)
 ));
}

function resultView(state) {
 if(state.phase==='demo_miss')return '<section class="ask-results" role="status"><h2>站内暂未收录相近问题</h2><p>这不代表知乎没有答案。可以换个关键词，或从下面选一个已有回答的问题继续。</p></section>';
 if(state.phase==='error')return `<p class="ask-status" role="alert">${esc(state.error??'再写具体一点，或者直接选择下方的问题。')}</p>`;
 return '';
}

export function askView(state, {nav,catalog=[],supportedQuestions}={}) {
 const context=followUpTopic(catalog,state.about,state.topic);
 const topic=state.phase==='local'?state.items?.[0]:state.phase==='idle'?context:null;
 const destination=(isDemoSupported(topic)||topic?.isHot)?followUpReaderLink(topic,context?.id===topic.id?state.fromBranch:null):null;
 const caption=state.phase==='local'?'问乎已有回答':'可直接追问';
 const available=(supportedQuestions??catalog).filter(isDemoSupported);
 const prioritized=supportedQuestions?available:[...starterIds.flatMap(id=>available.find(row=>row.id===id)??[]),...available];
 const starters=[...new Map(prioritized.filter(row=>row.id!==topic?.id).map(row=>[row.id,row])).values()].slice(0,6);
 const remaining=prioritized.filter((row,i,arr)=>arr.findIndex(x=>x.id===row.id)===i&&!starters.some(s=>s.id===row.id)&&row.id!==topic?.id);
 const recommendations=starters.length&&!state.about?`<section class="ask-supported" aria-labelledby="ask-supported-heading">
   <h2 id="ask-supported-heading">可以直接探索的问题</h2>
   <p>这些问题已收录真实知乎回答，点开即可开始阅读。</p>
   <ul class="compact-galaxies" aria-labelledby="ask-supported-heading">${starters.map((item,i)=>galaxyRow({
    title:item.title,href:branchLink(item),tone:tones[i%tones.length]
   })).join('')}</ul>
   ${remaining.length?`<details class="ask-all-questions"><summary>查看全部 ${starters.length+remaining.length} 个支持的问题</summary><ul class="compact-galaxies">${remaining.map((item,i)=>galaxyRow({title:item.title,href:branchLink(item),tone:tones[i%tones.length]})).join('')}</ul></details>`:''}
  </section>`:'';

 return `<section class="ask-page">
   ${stepControls(nav,'#/')}
   <section class="ask-panel surface" aria-labelledby="ask-heading">
    <header class="page-head"><h1 id="ask-heading">我有想问的具体问题</h1></header>
    <aside class="ask-demo-note" id="ask-demo-note" aria-label="测试版使用说明">
      <span class="ask-demo-icon" aria-hidden="true">i</span>
      <div><strong>测试版仅查询站内内容</strong><p>知乎 API 的实时检索有调用额度限制，这一版不会调用它。输入感兴趣的问题，或直接点选下方已经收录的问题。</p></div>
    </aside>
    <form id="ask-form">
      <label for="ask-question">你想问什么？</label>
      <textarea id="ask-question" name="question" rows="3" maxlength="160" required aria-describedby="ask-demo-note" placeholder="例如：二手手机怎么验机？">${esc(state.input??'')}</textarea>
      <button class="primary" type="submit">查找站内回答</button>
      ${destination?`<div class="ask-context-choice"><span id="ask-galaxy-caption">${caption}</span><ul class="compact-galaxies" aria-labelledby="ask-galaxy-caption">${galaxyRow({title:topic.title,href:destination})}</ul></div>`:''}
    </form>
    <div id="ask-result" tabindex="-1">${resultView(state)}</div>
    ${recommendations}
   </section>
 </section>`;
}
