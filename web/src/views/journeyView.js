import { categories } from '../discovery.js';
import { flightSteps, recommendFlights, selectedGear } from '../flight.js';
import { orbitLink, questionLink } from '../router.js';
import { esc } from './common.js';
import { planetFor, planetVisual } from '../planets.js';
import { companionFigure, wearable } from './companionView.js';

const featuredTopics = [
  ['study-domestic-vs-abroad', '在国内读研，还是出国读研？'],
  ['city-choice', '留在深圳，还是回老家？'],
  ['bigtech-vs-civil-service', '进互联网大厂，还是考公？'],
  ['high-school-love', '高中喜欢的人，后来怎样了？'],
];

export function companionView(selections) {
  const gear = selectedGear(selections);
  return `<div class="companion-portrait">${companionFigure(selections)}</div>
    <dl class="companion-gear">${gear.map(({ step, option }) => `<div><dt>${step.slot}</dt><dd>${option?.gear ?? '待选择'}</dd></div>`).join('')}</dl>`;
}

export function journeyEntryView(selections, questions) {
  const topics = featuredTopics.flatMap(([id, title]) => {
    if (!questions.some(question => question.id === id)) return [];
    return `<a class="journey-topic" href="${esc(questionLink(id))}">
      <strong>${esc(title)}</strong>
      <span class="journey-topic-arrow" aria-hidden="true">→</span>
    </a>`;
  }).join('');
  return `<section class="journey-entry surface" aria-labelledby="journey-entry-title">
    <header class="journey-entry-copy">
      <h1 id="journey-entry-title">如果当初选了另一条路，<span>后来呢？</span></h1>
      <p>读知乎答主的真实经历，对照同一个人生路口的不同选择。</p>
    </header>
    <div class="journey-entry-stage">
      <div class="journey-entry-portrait" role="img" aria-label="刘看山">${companionFigure(selections)}</div>
      ${topics ? `<nav class="journey-topics" aria-label="精选问题">${topics}</nav>` : ''}
    </div>
    <a class="primary journey-entry-action" href="#/custom">定制自己的问题 <span aria-hidden="true">→</span></a>
  </section>`;
}

function recommendation({ item, reason, planet }, index) {
  const count = item.branches.length;
  const href = item.format === 'story' ? questionLink(item.id) : orbitLink(item);
  return `<a class="launch-route course-tone-${index % 4}" href="${esc(href)}">
    <span class="launch-planet" data-course="${esc(item.id)}" data-course-active>${planetVisual(planet)}</span>
    <span class="launch-caption">
      <small>${categories[item.category]} · ${count} 种选择</small>
      <strong>${esc(item.title)}</strong>
      ${reason ? `<small>与你关注的「${esc(reason)}」相关</small>` : ''}
      <span class="launch-action">查看题目 <span aria-hidden="true">→</span></span>
    </span>
  </a>`;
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
      <h1>推荐与续读</h1>
      <button type="button" class="secondary" data-action="journey-edit">${Object.keys(flight.selections).length ? '调整刘看山搭配' : '搭配刘看山'}</button>
    </header>
    ${resume ? `<a class="resume-card surface" href="${esc(resume.href)}"><span><b>继续上次阅读</b><small>${esc(resume.label)}</small></span><span aria-hidden="true">→</span></a>` : ''}
    <section class="launch-board star-field" data-flight-map="home" aria-labelledby="launch-title">
      <canvas class="course-canvas" data-course-lines aria-hidden="true"></canvas>
      <header class="launch-head course-layer"><h2 id="launch-title">推荐故事</h2></header>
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
    <div class="crumb"><a class="back" href="#/journey">← 推荐与续读</a></div>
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
            <button class="primary" type="submit">${step === flightSteps.length - 1 ? '查看推荐故事' : '下一步'} <span aria-hidden="true">→</span></button>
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
