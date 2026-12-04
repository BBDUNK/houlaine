import { esc, illustration } from './common.js';
import { questionLink } from '../router.js';

export function plazaView(questions) {
  const [lead, ...others] = questions;
  const leadTitle = esc(lead.title).replace('，', '，<wbr>');
  return `<section class="cover">
    <div class="cover-copy">
      <p class="eyebrow"><span class="rule"></span>${esc(lead.tag)}</p>
      <h1>${leadTitle}</h1>
      <p class="premise">${esc(lead.premise)}</p>
      <a class="primary" href="${questionLink(lead.id)}">进入这道题</a>
    </div>
    <div class="cover-art">${illustration(lead)}</div>
  </section>
  <section class="collection" aria-labelledby="more">
    <div class="section-head"><h2 id="more">更多人生问题</h2><span class="hairline"></span></div>
    <div class="card-grid">${others.map(q => `<a class="story-card" href="${questionLink(q.id)}">
      <div class="card-art">${illustration(q)}</div><div class="card-copy"><h3>${esc(q.title)}</h3><p>${esc(q.premise)}</p></div>
    </a>`).join('')}</div>
  </section>
  <footer><span class="footer-brand">后来呢</span><a href="#/audit">查看 AI 取材与核对样例</a></footer>`;
}
