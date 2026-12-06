import { homeDescription, homeFocus, homeLead } from '../brand.js';
import { demoVersionLabel } from '../demoVersion.js';
import { flightSteps, recommendFlights, selectedGear, optionsForStep } from '../flight.js';
import { branchLink, questionLink } from '../router.js';
import { esc } from './common.js';
import { companionFigure, wearable } from './companionView.js';
import { networkEntry } from '../network.js';
import { galaxyIcon } from './networkView.js';

const featuredTopics = [
  ['study-domestic-vs-abroad', '在国内读研，还是出国读研？'],
  ['city-choice', '留在深圳，还是回老家？'],
  ['bigtech-vs-civil-service', '进互联网大厂，还是考公？'],
  ['high-school-love', '高中喜欢的人，后来怎样了？'],
];

export function companionView(selections) {
  const gear = selectedGear(selections);
  return `<div class="companion-portrait" role="img" aria-label="刘看山">${companionFigure(selections)}</div>
    <dl class="companion-gear">${gear.map(({ step, option }) => `<div><dt>${step.slot}</dt><dd>${option?.gear ?? '待选择'}</dd></div>`).join('')}</dl>`;
}

export function journeyEntryView(selections, questions) {
  const topics = featuredTopics.flatMap(([id, title]) => {
    if (!questions.some(question => question.id === id)) return [];
    return `<a class="journey-topic" href="${id === 'city-choice' ? networkEntry : esc(questionLink(id))}">
      <strong>${esc(title)}</strong>
      <span class="journey-topic-arrow" aria-hidden="true">→</span>
    </a>`;
  }).join('');
  return `<section class="journey-entry surface" aria-labelledby="journey-entry-title">
    <header class="journey-entry-copy">
      <h1 id="journey-entry-title">${esc(homeLead)}<span>${esc(homeFocus)}</span></h1>
      <p>${esc(homeDescription)}</p>
    </header>
    <div class="journey-entry-stage">
      <div class="journey-entry-portrait" role="img" aria-label="刘看山">${companionFigure({}, 'home')}</div>
      ${topics ? `<nav class="journey-topics" aria-label="精选问题">${topics}</nav>` : ''}
    </div>
    <div class="journey-home-actions">
      <a class="primary journey-entry-action" href="#/ask">我有想问的具体问题</a>
      <a class="secondary journey-entry-action" href="#/setup">了解自己可能遇到的问题 <span aria-hidden="true">→</span></a>
    </div>
    <small class="journey-demo-version" aria-label="当前版本：${esc(demoVersionLabel)}">${esc(demoVersionLabel)}</small>
  </section>`;
}

const tones = ['blue', 'jade', 'amber', 'violet', 'rose', 'cyan'];
const planet = tone => `<span class="route-planet ${tones.includes(tone) ? `route-planet--${tone}` : ''}" aria-hidden="true"></span>`;
export function journeyTone(stops) {
  return tones.find(tone => !stops.some(stop => stop.tone === tone))
    ?? tones[(tones.indexOf(stops.at(-1)?.tone) + 1) % tones.length];
}

export function journeyMapView(stops, selections, active) {
  const cursor = stops.findIndex(stop=>stop.href===active);
  return `<ol class="journey-map-rail">
    ${[{ id:'', title:'主基地', href:'#/journey', kind:'base' },...stops].map((stop,i)=>{
      const here = stop.href === active;
      const future = i > cursor+1;
      const mark = stop.kind === 'galaxy' ? galaxyIcon(stop.tone) : stop.kind === 'base'
        ? '<span class="route-rocket" aria-hidden="true">🚀</span>' : planet(stop.tone);
      const title = esc(stop.title);
      const type = stop.kind === 'galaxy' ? '星系 · ' : stop.kind === 'planet' ? '星球 · ' : '';
      return `<li class="route-stop${future?' route-stop--future':''}" data-stop-kind="${esc(stop.kind ?? 'galaxy')}" data-stop-href="${esc(stop.href)}">
        ${future ? `<span class="route-stop-link" aria-hidden="true">${mark}<span class="route-stop-name">${title}</span></span>`
          : `<a href="${esc(stop.href)}" ${here?'aria-current="location"':''} title="${type+title}">${mark}<span class="route-stop-name">${title}</span></a>`}
      </li>`;
    }).join('')}
  </ol><span class="map-kanshan">${companionFigure(selections)}</span>`;
}

export function journeySuggestions(flight, catalog, current) {
  const visited = flight.stops.map(stop => stop.id);
  const suggestions = recommendFlights(catalog, flight.selections, current ? visited : []);
  const items = suggestions.length || !current ? suggestions : recommendFlights(catalog, flight.selections, [current]);
  const used = new Set(flight.stops.map(stop => stop.tone));
  const currentTone = flight.stops.find(stop => stop.id === current)?.tone;
  const colors = [...tones.filter(tone => !used.has(tone)), ...tones.filter(tone => used.has(tone) && tone !== currentTone)];
  let nextColor = 0;
  return `<section class="journey-suggestions" aria-labelledby="journey-suggestions-title">
    <h2 id="journey-suggestions-title">${current ? '接下来想看哪个问题？' : '为你推荐的问题'}</h2>
    <ul>${items.map(({ item }) => {
      const stop = flight.stops.findLast(visit => visit.id === item.id);
      const tone = stop?.tone ?? colors[nextColor++ % colors.length];
      const href = stop?.href ?? branchLink(item);
      return `<li><a class="journey-suggestion surface" href="${esc(href)}" data-journey-stop="${esc(item.id)}" data-tone="${esc(tone)}">${galaxyIcon(tone)}<span>${esc(item.title)}</span></a></li>`;
    }).join('')}</ul>
  </section>`;
}

export function journeyView(flight, catalog) {
  return `<div class="home-page">
    ${journeySuggestions(flight, catalog)}
    ${flight.note ? `<details class="saved-flight-note surface"><summary>上次留下的笔记</summary><p>${esc(flight.note)}</p></details>` : ''}
  </div>`;
}

export function setupView(flight) {
  const { step, selections } = flight;
  const stage = flightSteps[step];
  return `<div class="setup-page">
    <div class="crumb"><a class="back" href="#/">← 私人旅途</a></div>
    <header class="setup-preview">
      <div id="companion-preview">${companionView(selections)}</div>
      <h1>搭配刘看山</h1>
      <button type="button" class="setup-mascot-help" data-action="mascot-help" aria-haspopup="dialog"><span class="setup-mascot-icon" aria-hidden="true">!</span>什么是刘看山？</button>
      <dialog class="setup-mascot-dialog" id="setup-mascot-dialog" aria-labelledby="setup-mascot-title">
        <h2 id="setup-mascot-title">什么是刘看山？</h2>
        <p>刘看山是一只来自北极的白色小狐狸，也是知乎的吉祥物。在知途里，它就是你的旅伴：戴上你选的帽子，背上行囊，陪你去看不同答主走过的路。</p>
        <form method="dialog"><button class="secondary" autofocus>知道了</button></form>
      </dialog>
      <p class="sr-only" id="equipment-status" role="status"></p>
    </header>
    <section class="setup-form surface" aria-label="搭配选项">
      <ol class="setup-steps" aria-label="搭配步骤">${flightSteps.map((item, index) =>
        `<li ${index === step ? 'aria-current="step"' : ''} data-done="${Boolean(selections[item.id]) || index < step}">
          <button type="button" class="setup-step-btn" data-action="journey-goto" data-value="${index}"${flightSteps.slice(0,index).some(item=>!selections[item.id])?" disabled":""}>
            <span>${selections[item.id] ? '✓' : index + 1}</span>${item.label}
          </button>
        </li>`).join('')}</ol>
      <form id="journey-form">
        <fieldset>
          <legend id="journey-question" tabindex="-1">${stage.prompt}</legend>
          <p class="setup-hint">${stage.detail}</p>
          <div class="journey-options" role="group" aria-label="${stage.label}选项">${optionsForStep(stage,selections).map(option => `<label class="gear-option">
            <input type="radio" name="experience" value="${option.id}" ${selections[stage.id] === option.id ? 'checked' : ''} required>
            <span class="option-wearable">${stage.slot?wearable(stage.id, option):'<span class="age-step-symbol" aria-hidden="true"></span>'}</span>
            <span><strong>${option.label}</strong>${option.gear?`<small>${option.gear}</small>`:''}</span>
          </label>`).join('')}</div>
        </fieldset>
        <div class="setup-actions button-row">
          ${step ? '<button type="button" class="secondary" data-action="journey-previous">上一步</button>' : ''}
          <button class="primary" type="submit">${step === flightSteps.length - 1 ? '查看推荐故事' : '下一步'} <span aria-hidden="true">→</span></button>
        </div>
      </form>
    </section>
    <div class="button-row entry-links">
      <a class="back" href="#/plaza">去知识广场</a>
    </div>
  </div>`;
}