import { esc } from './common.js';

const arrow= (left) => '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="'+
  (left?'M19 12H5m7-7-7 7 7 7':'M5 12h14m-7-7 7 7-7 7')+
  '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export function stepControls(nav = {}, fallback = '#/', {backAction}={}) {
  return `<nav class="step-controls" aria-label="步骤导航">
    <button type="button" ${backAction ? `data-action="${esc(backAction)}"` : `data-step-direction="back" data-step-fallback="${esc(fallback)}"`} aria-label="返回上一问" title="返回上一问">${arrow(true)}</button>
    <button type="button" data-step-direction="forward" aria-label="前往下一步" title="前往下一步"${nav.forward ? '' : ' disabled'}>${arrow(false)}</button>
  </nav>`;
}
