import { back, esc } from './common.js';
import { branchLink } from '../router.js';
import { galaxyRow } from './compactReader.js';

export function choiceView(q, { featured = false } = {}) {
  const tones = ['blue','jade','amber','violet'];
  return `<section class="compact-topic">
    ${featured ? `<div class="crumb">${back}</div>` : ''}
    <header class="page-head"><h1>${esc(q.title)}</h1></header>
    <ul class="compact-galaxies" aria-label="选择路线">${q.routes.map((route,i)=>galaxyRow({
      title:route.name,tone:tones[i%4],href:branchLink(q,route.id),action:featured?null:'choose',value:route.id,
    })).join('')}</ul>
  </section>`;
}
