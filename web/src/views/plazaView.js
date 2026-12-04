import { esc, illustration } from './common.js';
import { questionLink } from '../router.js';

export function plazaView(questions) {
  const [lead, ...others] = questions;
  const leadTitle = esc(lead.title).replace('，', '，<wbr>');
  return `<div class="personal-entry">
    <p>沿着知乎过来人的经历，看看不同选择走到了哪里。</p>
    <a class="secondary" href="#/custom">生成我的专属世界线</a>
  </div>
  <section class="cover cover--worldline">
    <div class="cover-copy">
      <p class="eyebrow"><span class="rule"></span>${esc(lead.tag)}</p>
      <h1>${leadTitle}</h1>
      <p class="premise">${esc(lead.premise)}</p>
      <a class="primary" href="${questionLink(lead.id)}">进入升学世界线</a>
    </div>
    <div class="lead-branches">${lead.routes.map(route => `<div><b>${esc(route.name)}</b>
      <p>${route.narrators.map(person => esc(person.author)).join('、')}</p></div>`).join('')}</div>
  </section>
  <section class="collection" aria-labelledby="more">
    <div class="section-head"><h2 id="more">更多精选世界线</h2><span class="hairline"></span></div>
    <div class="card-grid">${others.map(q => `<a class="story-card" href="${questionLink(q.id)}">
      <div class="card-art">${illustration(q)}</div><div class="card-copy"><h3>${esc(q.title)}</h3><p>${esc(q.premise)}</p></div>
    </a>`).join('')}</div>
  </section>
  <footer><span class="footer-brand">回到未来</span><a href="#/audit">查看 AI 取材与核对样例</a></footer>`;
}
