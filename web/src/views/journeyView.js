import { categories } from '../discovery.js';
import { flightSteps, recommendFlights, selectedGear } from '../flight.js';
import { comparisonLink, orbitLink } from '../router.js';
import { esc } from './common.js';
import { planetFor, planetVisual } from '../planets.js';
import { companionFigure, wearable } from './companionView.js';

export function companionView(selections) {
  const gear = selectedGear(selections);
  return `<div class="companion-portrait">${companionFigure(selections)}</div>
    <dl class="companion-gear">${gear.map(({ step, option }) => `<div><dt>${step.slot}</dt><dd>${option?.gear ?? '待选择'}</dd></div>`).join('')}</dl>`;
}

function recommendation({ item, branch, reason, planet }, index) {
  const story = item.format === 'story';
  const href = story ? comparisonLink(item, { _route: branch.id }) : orbitLink(item, branch.id);
  return `<a class="launch-route course-tone-${index}" href="${esc(href)}">
    <span class="launch-planet" data-course="${esc(item.id)}" data-course-active>${planetVisual(planet)}</span>
    <span class="launch-caption">
      <small>${categories[item.category]}</small><strong>${esc(item.title)}</strong>
      ${reason ? `<small>与你关注的「${esc(reason)}」相关</small>` : ''}
      <b>${story ? '看两条航线' : '查看答主星球'} <span aria-hidden="true">→</span></b>
    </span>
  </a>`;
}

export function journeyView(flight, catalog, resume) {
  const shownTiles = new Set();
  const suggestions = recommendFlights(catalog, flight.selections).map((suggestion, index) => {
    const planet = planetFor(suggestion.item, suggestion.branch, undefined, index);
    planet.phase = Math.max(0, planet.tiles.findIndex(tile => !shownTiles.has(tile)));
    shownTiles.add(planet.tiles[planet.phase]);
    return { ...suggestion, planet };
  });
  return `<div class="home-page">
    <header class="page-head">
      <div><h1>我的航线</h1><p>从刘看山所在的起点，飞向一个想探索的路口。</p></div>
      <div class="button-row"><button type="button" class="secondary" data-action="journey-edit">调整装备</button>
        <a class="primary" href="#/plaza">探索世界线广场 →</a></div>
    </header>
    ${resume ? `<a class="resume-card surface" href="${esc(resume.href)}"><span><b>继续上次阅读</b><small>${esc(resume.label)}</small></span><span aria-hidden="true">→</span></a>` : ''}
    <section class="launch-board star-field" data-flight-map="home" aria-labelledby="launch-title">
      <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
      <header class="launch-head course-layer"><h2 id="launch-title">${suggestions.some(item => item.reason) ? '为你推荐的星系' : '从一个星系出发'}</h2></header>
      <div class="launch-layout course-layer">
        <div class="launch-origin">
          <div class="launch-dock" data-course-origin>${companionFigure(flight.selections, 'launch')}</div>
          <p>刘看山 · 你的起点</p>
        </div>
        <div class="launch-destinations">${suggestions.map(recommendation).join('')}</div>
      </div>
    </section>
    ${flight.note ? `<details class="saved-flight-note surface"><summary>上次留下的笔记</summary><p>${esc(flight.note)}</p></details>` : ''}
  </div>`;
}

export function setupView(flight) {
  const { step, selections } = flight;
  const stage = flightSteps[step];
  return `<div class="setup-page">
    ${flight.done ? '<div class="crumb"><a class="back" href="#/">← 我的航线</a></div>' : ''}
    <header class="page-head">
      <div><h1>装配刘看山</h1><p>每个选择都会添一件装备，完成后就能出发。</p></div>
    </header>
    <div class="setup-layout">
      <aside class="setup-preview surface" aria-label="刘看山装备预览">
        <h2>登舰前的刘看山</h2>
        <div id="companion-preview">${companionView(selections)}</div>
        <p class="sr-only" id="equipment-status" role="status"></p>
      </aside>
      <section class="setup-form surface">
        <ol class="setup-steps" aria-label="装配步骤">${flightSteps.map((item, index) =>
          `<li ${index === step ? 'aria-current="step"' : ''} data-done="${index < step}"><span>${index < step ? '✓' : index + 1}</span>${item.label}</li>`).join('')}</ol>
        <form id="journey-form">
          <fieldset>
            <legend id="journey-question" tabindex="-1">${stage.prompt}</legend>
            <p class="setup-hint">${stage.detail}</p>
            <div class="journey-options">${stage.options.map(option => `<label class="gear-option">
              <input type="radio" name="experience" value="${option.id}" ${selections[stage.id] === option.id ? 'checked' : ''} required>
              <span class="option-wearable">${wearable(stage.id, option)}</span>
              <span><strong>${option.label}</strong><small>${option.gear}</small></span>
            </label>`).join('')}</div>
          </fieldset>
          <div class="setup-actions button-row">
            ${step ? '<button type="button" class="secondary" data-action="journey-previous">上一步</button>' : ''}
            <button type="button" class="text-button" data-action="journey-skip">跳过这一步</button>
            <button class="primary" type="submit">${step === flightSteps.length - 1 ? '出发，查看我的航线' : '下一步'} <span aria-hidden="true">→</span></button>
          </div>
        </form>
        ${Object.keys(selections).length ? '<button type="button" class="text-button setup-reset" data-action="journey-reset">清空装备</button>' : ''}
      </section>
    </div>
  </div>`;
}
