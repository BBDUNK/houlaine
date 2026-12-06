import { homeDescription, homeFocus, homeLead, homeTagline } from '../brand.js';
import { demoVersionLabel } from '../demoVersion.js';
import { flightSteps, recommendFlights, selectedGear, optionsForStep } from '../flight.js';
import { branchLink } from '../router.js';
import { esc } from './common.js';
import { companionFigure, wearable } from './companionView.js';
import {homeDestinations,homeExploration} from '../homeExploration.js';
import { galaxyIcon } from './networkView.js';
import { knowledgeWebView } from './knowledgeWebView.js';

export function companionView(selections) {
  const gear = selectedGear(selections);
  return `<div class="companion-portrait" role="img" aria-label="刘看山">${companionFigure(selections)}</div>
    <dl class="companion-gear">${gear.map(({ step, option }) => `<div><dt>${step.slot}</dt><dd>${option?.gear ?? '待选择'}</dd></div>`).join('')}</dl>`;
}

export function journeyEntryView(catalog) {
  const sample = homeExploration(catalog);
  const topics = homeDestinations(catalog).map(({title,href,label})=>
    `<a class="journey-topic" href="${esc(href)}">
      <span class="journey-topic-copy"><small>${esc(label)}</small><strong>${esc(title)}</strong></span>
      <span class="journey-topic-arrow" aria-hidden="true">→</span>
    </a>`).join('');
  const trail = sample?.trail.length > 1 ? `<ol class="journey-example-trail" aria-label="示例：一条可走通的路线">
    ${sample.trail.map(({name,reason})=>`<li${reason?` title="${esc(reason)}"`:''}>${esc(name)}</li>`).join('')}
  </ol>` : '';
  return `<section class="journey-entry surface" aria-labelledby="journey-entry-title">
    <header class="journey-entry-copy">
      <h1 id="journey-entry-title">${esc(homeLead)}<span>${esc(homeFocus)}</span></h1>
      <p>${esc(homeDescription)}</p>
      <p class="journey-entry-tagline">${esc(homeTagline)}</p>
    </header>
    <div class="journey-home-actions">
      <a class="primary journey-entry-action" href="${esc(sample?.entry ?? '#/ask')}">${sample?'开启第一次探索':'从已收录问题开始'}</a>
      <a class="secondary journey-entry-action" href="#/setup">定制我的探索旅程 <span aria-hidden="true">→</span></a>
    </div>
    <div class="journey-entry-stage">
      ${knowledgeWebView()}
      <div class="journey-entry-portrait" role="img" aria-label="刘看山">${companionFigure({}, 'home')}</div>
      ${topics ? `<nav class="journey-topics" aria-label="从这里继续追问">${topics}</nav>` : ''}
    </div>
    ${trail}
    <a class="journey-catalog-link" href="#/ask">浏览已收录问题 <span aria-hidden="true">→</span></a>
    <small class="journey-demo-version" aria-label="当前版本：${esc(demoVersionLabel)}">${esc(demoVersionLabel)}</small>
  </section>
  ${sample?.trail.length > 1 ? `<section class="journey-poster-teaser surface" aria-labelledby="journey-poster-teaser">
    <div><h2 id="journey-poster-teaser">每一次好奇，都有迹可循</h2><p>结束探索后，把亲自走过的路线带走。</p></div>
    <figure class="journey-poster-example"><figcaption>探索海报示意</figcaption>
      <strong>${sample.atlas.lightYears} <span>光年</span></strong><p>${sample.atlas.galaxies} 个星系 · ${sample.atlas.planets} 颗星球</p>
    </figure>
  </section>` : ''}`;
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
        <p>刘看山是一只来自北极的白色小狐狸，也是知乎的吉祥物。在问乎里，它就是你的旅伴：戴上你选的帽子，背上行囊，陪你去看不同答主走过的路。</p>
        <form method="dialog"><button class="secondary" autofocus>知道了</button></form>
      </dialog>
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
          <div class="journey-options" role="group" aria-label="${stage.label}选项">${optionsForStep(stage,selections).map(option => `<button type="submit" name="experience" value="${option.id}" class="gear-option" data-chosen="${selections[stage.id] === option.id}">
            <span class="option-wearable">${stage.slot?wearable(stage.id, option):'<span class="age-step-symbol" aria-hidden="true"></span>'}</span>
            <span><strong>${option.label}</strong>${option.gear?`<small>${option.gear}</small>`:''}</span>
            <span class="gear-option-next" aria-hidden="true">${selections[stage.id] === option.id ? '✓' : '›'}</span>
          </button>`).join('')}</div>
        </fieldset>
        ${step ? '<div class="setup-actions button-row"><button type="button" class="secondary" data-action="journey-previous">上一步</button></div>' : ''}
      </form>
    </section>
    <div class="button-row entry-links">
      <a class="back" href="#/plaza">去知识广场</a>
    </div>
  </div>`;
}