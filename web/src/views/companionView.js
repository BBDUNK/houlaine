import { personaOption, selectedGear } from '../flight.js';

function accessorySvg(id) {
  switch (id) {
    case 'glasses':
      return `<g>
        <circle cx="46" cy="54" r="9.5" fill="rgba(255,255,255,0.28)" stroke="#182745" stroke-width="2.7"/>
        <circle cx="74" cy="54" r="9.5" fill="rgba(255,255,255,0.28)" stroke="#182745" stroke-width="2.7"/>
        <line x1="55.5" y1="54" x2="64.5" y2="54" stroke="#182745" stroke-width="2.7"/>
      </g>`;
    case 'shades':
      return `<g>
        <rect x="34" y="47" width="22" height="14" rx="5" fill="#111827"/>
        <rect x="64" y="47" width="22" height="14" rx="5" fill="#111827"/>
        <line x1="56" y1="52" x2="64" y2="52" stroke="#111827" stroke-width="3"/>
        <line x1="38" y1="51" x2="45" y2="51" stroke="#60a5fa" stroke-width="1.8" stroke-linecap="round"/>
        <line x1="68" y1="51" x2="75" y2="51" stroke="#60a5fa" stroke-width="1.8" stroke-linecap="round"/>
      </g>`;
    case 'scarf':
      return `<g>
        <path d="M34,79 Q60,89 86,79 L84,90 Q60,99 36,90 Z" fill="#dc2626"/>
        <path d="M68,85 L79,85 L83,106 L71,104 Z" fill="#b91c1c"/>
        <line x1="42" y1="84" x2="77" y2="84" stroke="#fecaca" stroke-width="1.8" stroke-dasharray="4 3"/>
      </g>`;
    case 'tie':
      return `<g>
        <polygon points="55,81 65,81 63,89 57,89" fill="#004bb8"/>
        <polygon points="57,89 63,89 66,110 60,115 54,110" fill="#0063ec"/>
      </g>`;
    case 'bowtie':
      return `<g>
        <polygon points="44,79 58,86 44,93" fill="#0b7462"/>
        <polygon points="76,79 62,86 76,93" fill="#0b7462"/>
        <circle cx="60" cy="86" r="3.6" fill="#08594c"/>
      </g>`;
    case 'compass':
      return `<g>
        <path d="M44,80 Q60,93 76,80" fill="none" stroke="#b45309" stroke-width="2"/>
        <circle cx="60" cy="93" r="8.5" fill="#fffbeb" stroke="#d97706" stroke-width="2.2"/>
        <polygon points="60,87 63,93 60,99 57,93" fill="#dc2626"/>
      </g>`;
    default:
      return '';
  }
}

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
  if (step === 'accessory') {
    return `<span class="wearable-svg-badge" aria-hidden="true"><svg viewBox="0 0 120 120">${accessorySvg(option.id)}</svg></span>`;
  }
  if (step === 'persona') {
    return `<span class="wearable-persona-ring gear-tone--${option.tone}" aria-hidden="true"><span></span></span>`;
  }
  if (step === 'childhood' && (option.id === 'campus-grad' || option.id === 'star-explorer')) {
    return `<span class="wearable-svg-badge" aria-hidden="true"><svg viewBox="0 0 120 120">${extraHatSvg(option.id)}</svg></span>`;
  }
  return `<span class="wearable wearable--${step} gear-tone--${option.tone}" data-style="${option.id}" aria-hidden="true"><span></span></span>`;
}

export function companionFigure(selections = {}, size = 'dressing') {
  const [{ option: hat }, { option: bag }, { option: accessory }, { option: persona }] = selectedGear(selections);
  const svgHat = hat && (hat.id === 'campus-grad' || hat.id === 'star-explorer') ? extraHatSvg(hat.id) : '';
  const svgAcc = accessory ? accessorySvg(accessory.id) : '';
  const personaTone = persona ? persona.tone : '';
  return `<span class="voyager voyager--${size}${personaTone ? ' voyager-aura--' + personaTone : ''}" aria-hidden="true">
    ${bag ? wearable('fork', bag) : ''}
    <img src="${import.meta.env.BASE_URL}flight/kanshan-portrait.webp" width="320" height="320" alt="">
    ${hat && !svgHat ? wearable('childhood', hat) : ''}
    ${svgHat || svgAcc ? `<svg class="voyager-svg" viewBox="0 0 120 120">${svgHat}${svgAcc}</svg>` : ''}
  </span>`;
}

export function personaSpeech(selections = {}) {
  return personaOption(selections);
}
