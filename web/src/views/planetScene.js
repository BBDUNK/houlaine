import { planetFor, planetVisual } from '../planets.js';
import { companionFigure } from './companionView.js';
import { esc } from './common.js';

export function planetScene(item, route, { scene, previous, travel = '', selections, stageLabel, person, memberIndex = 0 } = {}) {
  const planet = planetFor(item, route, scene, memberIndex);
  return `<section class="planet-scene planet-tone--${planet.tone}" data-travel="${travel}" aria-label="星球概览">
    <div class="planet-scene-label">
      <span class="planet-coordinate">${esc(route.name)}星系</span>
      <strong>${esc(person ? person.author + '的星球' : route.name)}</strong>
      <span>${esc(stageLabel ?? scene?.stage ?? '知乎原答')} <span aria-hidden="true">·</span> ${planet.landscape}</span>
    </div>
    <div class="planet-scene-art" aria-hidden="true">
      ${planetVisual(planet, { size: 'scene', previous })}
      ${companionFigure(selections, 'surface')}
    </div>
  </section>`;
}
