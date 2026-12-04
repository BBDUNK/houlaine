import { selectedGear } from '../flight.js';

export function wearable(step, option) {
  return `<span class="wearable wearable--${step} gear-tone--${option.tone}" data-style="${option.id}" aria-hidden="true"><span></span></span>`;
}

export function companionFigure(selections = {}, size = 'dressing') {
  const [{ option: hat }, { option: bag }, { option: neck }] = selectedGear(selections);
  return `<span class="voyager voyager--${size}" aria-hidden="true">
    ${bag ? wearable('fork', bag) : ''}
    <img src="${import.meta.env.BASE_URL}flight/kanshan-portrait.webp" width="320" height="320" alt="">
    ${hat ? wearable('childhood', hat) : ''}
    ${neck ? wearable('intent', neck) : ''}
  </span>`;
}
