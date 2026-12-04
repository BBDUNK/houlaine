import { categories } from '../discovery.js';
import { flightSteps, pilotId, recommendFlights, selectedGear } from '../flight.js';
import { orbitLink } from '../router.js';
import { esc } from './common.js';
import { planetFor, planetVisual } from '../planets.js';
import { companionFigure, wearable } from './companionView.js';

export function companionView(selections) {
  const gear = selectedGear(selections);
  return `<div class="companion-portrait" aria-hidden="true">
    ${companionFigure(selections)}
    </div>
    <dl class="companion-gear">${gear.map(({ step, option }) => `<div><dt>${step.slot}</dt><dd>${option?.gear ?? '待选择'}</dd></div>`).join('')}</dl>`;
}

function flightResults(flight, catalog, resume) {
  const results = recommendFlights(catalog, flight.selections);
  const intent = flight.selections.intent;
  const pilot = catalog.find(item => item.id === pilotId);
  return `<div class="flight-home">
    <section class="flight-panel">
      <div class="flight-heading">
        <h1>我的航线</h1>
        <p>选一个人生路口出发，在两条路之间来回看看。</p>
        <div class="flight-actions">
          ${resume ? `<a class="primary" href="${esc(resume.href)}">继续上次旅程 <span aria-hidden="true">→</span></a>` : ''}
          <button type="button" class="text-button" data-action="journey-edit">修改刘看山</button>
          <button type="button" class="text-button" data-action="journey-reset">从空装开始</button>
          <a class="back" href="#/plaza">探索世界线广场</a>
        </div>
        ${resume ? `<p class="resume-label">${esc(resume.label)}</p>` : ''}
      </div>
      <div class="flight-stops">
        ${results.map(({ item, branch, reason }) => `<article class="flight-stop">
          ${planetVisual(planetFor(item, branch), { size: 'card' })}
          <div><p class="orbit-topic">${categories[item.category]}</p>
            <h2><a href="${orbitLink(item, branch?.id)}">${esc(item.title)}</a></h2>
            <p>${reason ? '推荐给你 · ' + esc(reason) : esc(item.premise)}</p>
          </div>
          <a class="secondary" href="${orbitLink(item, branch?.id)}">${intent === 'alternate' && reason ? '看看另一条路' : '查看星系'} <span aria-hidden="true">→</span></a>
        </article>`).join('')}
      </div>
      ${pilot && !results.some(result => result.item.id === pilotId) ? `<a class="flight-demo back" href="${orbitLink(pilot)}">试航 · 国内读研与出国读研 →</a>` : ''}
    </section>
    <aside class="companion-panel">
      <h2>我的刘看山</h2>
      ${companionView(flight.selections)}
      ${flight.note ? `<section class="saved-flight-note"><h3>我的航行记录</h3><p>${esc(flight.note)}</p></section>` : ''}
    </aside>
  </div>`;
}

export function journeyView(flight, catalog, resume) {
  const { step, selections } = flight;
  const stage = flightSteps[step];
  if (!stage) return flightResults(flight, catalog, resume);
  const pilot = catalog.find(item => item.id === pilotId);
  return `<div class="flight-home flight-home--setup">
    <section class="flight-panel">
      <header class="flight-heading">
        <h1>带刘看山去看另一条路</h1>
        <p>按你的经历选一顶帽子、一件行囊和一个导航配饰。每选一项，刘看山就穿上它。</p>
        ${resume ? `<a class="back resume-setup" href="${esc(resume.href)}">继续上次旅程 · ${esc(resume.label)} →</a>` : ''}
      </header>
      <div class="flight-form-wrap">
        <p class="journey-progress-label">第 ${step + 1} 步，共 ${flightSteps.length} 步 <span>${stage.label}</span></p>
        <progress class="journey-progress" value="${step + 1}" max="${flightSteps.length}" aria-label="装配进度"></progress>
        <form id="journey-form">
          <fieldset>
            <legend id="journey-question" tabindex="-1">${stage.prompt}</legend>
            <p class="flight-question-detail">${stage.detail}</p>
            <div class="journey-options">${stage.options.map(option => `<label class="gear-option">
              <input type="radio" name="experience" value="${option.id}" ${selections[stage.id] === option.id ? 'checked' : ''} required>
              <span class="option-wearable">${wearable(stage.id, option)}</span>
              <span><strong>${option.label}</strong><small>${option.gear}</small></span>
            </label>`).join('')}</div>
          </fieldset>
          <div class="journey-actions">
            ${step ? '<button type="button" class="secondary" data-action="journey-previous">上一步</button>' : ''}
            <button type="button" class="text-button" data-action="journey-skip">跳过这一步</button>
            <button class="primary" type="submit">${step === flightSteps.length - 1 ? '查看我的航线' : '下一步'} <span aria-hidden="true">→</span></button>
          </div>
        </form>
        <div class="flight-links">
          <a class="back" href="#/plaza">直接浏览广场</a>
          ${pilot ? `<a class="back" href="${orbitLink(pilot)}">直接试航 · 读研星系</a>` : ''}
        </div>
      </div>
    </section>
    <aside class="companion-panel" aria-label="我的刘看山装备">
      <h2>我的刘看山</h2>
      <div id="companion-preview" aria-live="polite">${companionView(selections)}</div>
    </aside>
  </div>`;
}
