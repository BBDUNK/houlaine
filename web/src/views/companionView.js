import { selectedGear } from '../flight.js';

function extraHatSvg(id) {
  if (id === 'campus-grad') {
    return `<g>
      <polygon points="60,7 101,21 60,34 19,21" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
      <rect x="41" y="26" width="38" height="10" rx="3" fill="#334155"/>
      <line x1="93" y1="23" x2="97" y2="43" stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="97" cy="45" r="3.2" fill="#f59e0b"/>
    </g>`;
  }
  if (id === 'star-explorer') {
    return `<g>
      <circle cx="60" cy="52" r="42" fill="rgba(186,218,255,0.22)" stroke="#5b9bff" stroke-width="3"/>
      <path d="M33,34 A31,31 0 0 1 68,21" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/>
      <circle cx="98" cy="45" r="4" fill="#0063ec"/>
    </g>`;
  }
  return '';
}

export function wearable(step, option) {
  if (step === 'childhood' && (option.id === 'campus-grad' || option.id === 'star-explorer')) {
    return `<span class="wearable-svg-badge" aria-hidden="true"><svg viewBox="0 0 120 120">${extraHatSvg(option.id)}</svg></span>`;
  }
  return `<span class="wearable wearable--${step} gear-tone--${option.tone}" data-style="${option.id}" aria-hidden="true"><span></span></span>`;
}

export function companionFigure(selections = {}, size = 'dressing') {
  const [{ option: hat }, { option: bag }] = selectedGear(selections);
  const svgHat = hat && (hat.id === 'campus-grad' || hat.id === 'star-explorer') ? extraHatSvg(hat.id) : '';
  return `<span class="voyager voyager--${size}" aria-hidden="true">
    ${bag ? wearable('fork', bag) : ''}
    ${size === 'home' ? `<picture>
      <source media="(prefers-reduced-motion: no-preference)" srcset="${(import.meta.env?.BASE_URL ?? '/')}kanshan/greet.gif">
      <img src="${(import.meta.env?.BASE_URL ?? '/')}flight/kanshan-portrait.webp" width="320" height="320" alt="">
    </picture>` : `<img src="${(import.meta.env?.BASE_URL ?? '/')}flight/kanshan-portrait.webp" width="320" height="320" alt="">`}
    ${hat && !svgHat ? wearable('childhood', hat) : ''}
    ${svgHat ? `<svg class="voyager-svg" viewBox="0 0 120 120">${svgHat}</svg>` : ''}
  </span>`;
}