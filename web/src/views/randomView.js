import { branchLink } from '../router.js';
import { companionFigure } from './companionView.js';
import { networkEntry } from '../network.js';

export function randomDestinations(catalog) {
  const pilot={id:'city-choice',href:networkEntry};
  return [pilot,...catalog.filter(item=>item?.id!=='city-choice' && item?.branches?.length &&
    ['story','answers'].includes(item.format)).map(item=>({id:item.id,href:branchLink(item)}))];
}

export function pickRandomGalaxy(catalog, previous, random = Math.random) {
  const all=randomDestinations(catalog);
  const alternatives=all.filter(item=>item.id!==previous);
  const pool=alternatives.length?alternatives:all;
  const draw=Math.floor(random()*pool.length);
  return pool[Math.max(0,Math.min(draw,pool.length-1))];
}

export function randomView(selections) {
  return `<section class="random-journey surface" aria-labelledby="random-title">
    <header><h1 id="random-title">随机旅途</h1><p>让刘看山带你降落到一个意想不到的人生路口。</p></header>
    <div class="random-runway"><span aria-hidden="true" class="random-orbit"></span>
      <div class="random-voyager" role="img" aria-label="刘看山">${companionFigure(selections)}</div>
    </div>
    <button class="primary random-launch" type="button" data-action="launch-random">随机出发</button>
    <p class="random-status" role="status"></p>
  </section>`;
}
