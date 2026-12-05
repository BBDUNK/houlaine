import {renderCharacter} from '../kanshanMotion.js';
import {indexExperiences} from '../exploration.js';
import {contextMatch} from '../flight.js';
import {interestStarters} from '../interestStarters.js';
import { homeFocus, homeLead } from '../brand.js';
import { flightSteps, recommendFlights, selectedGear, optionsForStep } from '../flight.js';
import { branchLink } from '../router.js';
import { esc } from './common.js';
import { companionFigure, wearable } from './companionView.js';
import { galaxyIcon } from './networkView.js';

export function companionView(selections) {
  const gear = selectedGear(selections);
  return `<div class="companion-portrait" role="img" aria-label="刘看山">${companionFigure(selections)}</div>
    <dl class="companion-gear">${gear.map(({ step, option }) => `<div><dt>${step.slot}</dt><dd>${option?.gear ?? '待选择'}</dd></div>`).join('')}</dl>`;
}

export function journeyEntryView(flight={}, catalog=[]) {
  const highlights=['grad-four-paths','study-domestic-vs-abroad','shenzhen-housing','work-vs-postgrad-retry'];
  const bubbles=highlights.map(id=>catalog.find(item=>item.id===id)).filter(Boolean);
  if(bubbles.length<4)bubbles.push(...catalog.filter(item=>item.title&&!item.isHot&&!item.isPrivateImport&&!bubbles.includes(item)).slice(0,4-bubbles.length));
  return `<section class="journey-entry surface" aria-labelledby="journey-entry-title">
    <header class="journey-entry-copy"><h1 id="journey-entry-title">${esc(homeLead)}<span>${esc(homeFocus)}</span></h1></header>
    <div class="journey-entry-stage">
      <div class="journey-entry-portrait" role="img" aria-label="刘看山">${companionFigure(flight.selections, 'home')}</div>
      ${bubbles.map((topic,i)=>`<a class="home-question-bubble home-question-bubble--${i}" href="${esc(branchLink(topic))}"><span>${esc(topic.title)}</span></a>`).join('')}
    </div>
    <form id="start-live-exploration" class="journey-live-start" aria-label="开始实时探索">
      <label class="sr-only" for="start-zhihu-question">你现在想问什么？</label>
      <div><input id="start-zhihu-question" name="question" type="text" minlength="4" maxlength="160" required placeholder="你现在想问什么？">
      <button type="submit" class="primary">去知乎找答案</button></div>
    </form>
    <a class="secondary journey-personal-link" href="${flight.done?'#/journey':'#/setup'}">了解自己可能遇到的问题</a>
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
      const mark = stop.symbol==='route' ? planet(stop.tone) : stop.symbol==='answer' ? '<span class="trail-answer-node" aria-hidden="true"></span>' : stop.kind === 'galaxy' ? galaxyIcon(stop.tone) : stop.kind === 'base'
        ? '<span class="route-rocket" aria-hidden="true">🚀</span>' : planet(stop.tone);
      const title = esc(stop.title);
      const type = stop.symbol==='route' ? '星球 · ' : stop.symbol==='answer' ? '答主 · ' : stop.kind === 'galaxy' ? '星系 · ' : stop.kind === 'planet' ? '星球 · ' : '';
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

export function journeyView(flight,catalog=[]) {
 const starts=interestStarters(flight.selections);
 const indexed=new Set(indexExperiences(catalog).filter(n=>n.start||n.end).map(n=>n.topicId));
 const ready=starts.length?recommendFlights(catalog.filter(x=>indexed.has(x.id)&&!x.isPrivateImport&&contextMatch(x,flight.selections).fork),flight.selections).slice(0,2):[];
 const phase=optionsForStep(flightSteps[2],flight.selections).find(o=>o.id===flight.selections.fork);
 return `<section class="home-page interest-recommendations">
   <header class="page-head"><h1>为你推荐的问题</h1>
     ${starts.length?`<p>从「${esc(phase.label)}」出发。先看已有精选，也可以选一个新问题查知乎。</p>`:'<p>先选年龄段、成长经历和当前路口，找到值得探索的问题。</p>'}</header>
   ${ready.length?`<ul class="interest-starters" aria-label="已有精选阅读">${ready.map(({item})=>`<li><a class="journey-suggestion surface interest-starter" href="${esc(branchLink(item))}">${galaxyIcon('blue')}<span>${esc(item.title)}<small> · 已有精选</small></span><span aria-hidden="true">›</span></a></li>`).join('')}</ul>`:''}
   <ul class="interest-starters" aria-label="推荐问题">
    ${starts.map((title,i)=>`<li><a class="journey-suggestion surface interest-starter" href="#/ask" data-start-query="${esc(title)}">${galaxyIcon(tones[i%tones.length])}<span>${esc(title)}<small> · 待检索</small></span><span aria-hidden="true">›</span></a></li>`).join('')}
   </ul>
   <div class="button-row"><a class="secondary" href="${flight.done?'#/setup?edit=1':'#/setup'}">${flight.done?'重新配置':'了解自己可能遇到的问题'}</a><a class="text-button" href="#/ask">我自己提问</a></div>
 </section>`;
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
          <div class="journey-options" role="group" aria-label="${stage.label}选项">${optionsForStep(stage,selections).map(option => `<button type="button" class="gear-option" data-action="journey-select" data-value="${esc(option.id)}"${selections[stage.id]===option.id?' data-selected':''}>
            <span class="option-wearable">${stage.slot?wearable(stage.id, option):'<span class="age-step-symbol" aria-hidden="true"></span>'}</span>
            <span><strong>${option.label}</strong>${option.gear?`<small>${option.gear}</small>`:''}</span>
          </button>`).join('')}</div>
        </fieldset>
        <div class="setup-actions button-row">
          ${step ? '<button type="button" class="secondary" data-action="journey-previous">上一步</button>' : ''}
        </div>
      </form>
    </section>
    <div class="button-row entry-links">
      <a class="back" href="#/plaza">去知识广场</a>
    </div>
  </div>`;
}