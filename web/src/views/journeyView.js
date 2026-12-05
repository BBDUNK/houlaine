import { categories } from '../discovery.js';
import { flightSteps, recommendFlights, selectedGear } from '../flight.js';
import { branchLink, comparisonLink, orbitLink, readingLink } from '../router.js';
import { esc } from './common.js';
import { planetFor, planetVisual } from '../planets.js';
import { companionFigure, wearable } from './companionView.js';

export function companionView(selections) {
  const gear = selectedGear(selections);
  return `<div class="companion-portrait">${companionFigure(selections)}</div>
    <dl class="companion-gear">${gear.map(({ step, option }) => `<div><dt>${step.slot}</dt><dd>${option?.gear ?? '待选择'}</dd></div>`).join('')}</dl>`;
}

export function journeyEntryView(selections, previewQuestion) {
  const route = previewQuestion?.routes.find(item => item.id === 'back-home');
  const narrator = route?.narrators.find(item => item.id === 'zmpy');
  const scene = narrator?.scenes.find(item => item.stage === '后来');
  const previewHref = scene ? readingLink(previewQuestion, route, narrator, scene) : '#/plaza';
  return `<section class="journey-entry surface" aria-labelledby="journey-entry-title">
    <div class="journey-entry-copy">
      <h1 id="journey-entry-title">如果当初选了<span>那一条路</span>，后来呢？</h1>
      <div class="button-row">
        <a class="primary" href="${esc(previewHref)}">直接看一段故事 <span aria-hidden="true">→</span></a>
        <a class="secondary" href="#/setup">进行搭配 <span aria-hidden="true">→</span></a>
      </div>
    </div>
    <div class="journey-entry-portrait" aria-hidden="true">${companionFigure(selections)}</div>
  </section>`;
}

function recommendation({ item, reason, planet }, index) {
  const story = item.format === 'story';
  const count = item.branches.length;
  return `<article class="launch-route course-tone-${index % 4}">
    <span class="launch-planet" data-course="${esc(item.id)}" data-course-active>${planetVisual(planet)}</span>
    <span class="launch-caption">
      <small>${categories[item.category]}${count >= 3 ? ` · ${count} 轨平行` : ''}</small>
      <strong>${esc(item.title)}</strong>
      ${reason ? `<small>与你关注的「${esc(reason)}」相关</small>` : ''}
      <span class="launch-choices">
        ${story && count >= 3 ? `<a class="back" href="${esc(comparisonLink(item))}">同屏对照 ${count} 条路 <span aria-hidden="true">→</span></a>` : ''}
        <a class="back" href="${esc(orbitLink(item))}">进星系图 <span aria-hidden="true">→</span></a>
        ${item.branches.map(branch => {
          const href = story ? branchLink(item, branch.id) : orbitLink(item, branch.id);
          return `<a class="back" href="${esc(href)}">${esc(branch.name)} <span aria-hidden="true">→</span></a>`;
        }).join('')}
      </span>
    </span>
  </article>`;
}

export function journeyView(flight, catalog, resume) {
  const shownTiles = new Set();
  const suggestions = recommendFlights(catalog, flight.selections).map((suggestion, index) => {
    const planet = planetFor(suggestion.item, undefined, undefined, index);
    planet.phase = Math.max(0, planet.tiles.findIndex(tile => !shownTiles.has(tile)));
    shownTiles.add(planet.tiles[planet.phase]);
    return { ...suggestion, planet };
  });
  return `<div class="home-page">
    <header class="page-head">
      <div><h1>我的航线</h1><p>挑一座平行星系启程，看看走过另一条路的知乎过来人后来怎样。</p></div>
      <div class="button-row"><button type="button" class="secondary" data-action="journey-edit">调整装备</button>
        <a class="primary" href="#/plaza">探索七大星区 →</a></div>
    </header>
    ${resume ? `<a class="resume-card surface" href="${esc(resume.href)}"><span><b>继续上次阅读</b><small>${esc(resume.label)}</small></span><span aria-hidden="true">→</span></a>` : ''}
    <section class="launch-board star-field" data-flight-map="home" aria-labelledby="launch-title">
      <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
      <header class="launch-head course-layer"><h2 id="launch-title">${suggestions.some(item => item.reason) ? '为你推荐的平行星系' : '从一座平行星系出发'}</h2></header>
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

export function setupView(flight, resume) {
  const { step, selections } = flight;
  const stage = flightSteps[step];
  return `<div class="setup-page">
    <div class="crumb"><a class="back" href="#/journey">← 我的航线</a></div>
    <header class="page-head">
      <h1>装配刘看山</h1>
    </header>
    <div class="setup-layout">
      <aside class="setup-preview surface" aria-label="刘看山装备预览">
        <div class="setup-preview-head">
          <h2>登舰前的刘看山</h2>
          <button type="button" class="text-button" data-action="journey-random">🎲 随机搭配</button>
        </div>
        <div id="companion-preview">${companionView(selections)}</div>
        <p class="sr-only" id="equipment-status" role="status"></p>
      </aside>
      <section class="setup-form surface">
        <ol class="setup-steps" aria-label="装配步骤">${flightSteps.map((item, index) =>
          `<li ${index === step ? 'aria-current="step"' : ''} data-done="${Boolean(selections[item.id]) || index < step}">
            <button type="button" class="setup-step-btn" data-action="journey-goto" data-value="${index}">
              <span>${selections[item.id] ? '✓' : index + 1}</span>${item.label}
            </button>
          </li>`).join('')}</ol>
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
    <div class="button-row entry-links">
      <a class="back" href="#/plaza">直接探索七大星区（46 组平行议题）</a>
      <a class="back" href="#/custom">写下自己的问题</a>
      ${resume ? `<a class="back" href="${esc(resume.href)}" title="${esc(resume.label)}">继续上次阅读</a>` : ''}
    </div>
  </div>`;
}
