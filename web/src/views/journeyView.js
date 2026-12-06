import { flightSteps, recommendFlights, selectedGear } from '../flight.js';
import { orbitLink, questionLink } from '../router.js';
import { esc } from './common.js';
import { companionFigure, wearable } from './companionView.js';
import { networkEntry } from '../network.js';
import { galaxyIcon } from './networkView.js';
import { storyContinuation } from '../continuations.js';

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
      <h1 id="journey-entry-title">如果当初选了另一条路，<span>后来呢？</span></h1>
      <p>读知乎答主的真实经历，对照同一个人生路口的不同选择。</p>
    </header>
    <div class="journey-entry-stage">
      <div class="journey-entry-portrait" role="img" aria-label="刘看山">${companionFigure(selections)}</div>
      ${topics ? `<nav class="journey-topics" aria-label="精选问题">${topics}</nav>` : ''}
    </div>
    <a class="primary journey-entry-action" href="#/setup">定制自己的问题 <span aria-hidden="true">→</span></a>
  </section>`;
}

const tones = ['blue', 'jade', 'amber', 'violet', 'rose', 'cyan'];
const planet = tone => `<span class="route-planet ${tones.includes(tone) ? `route-planet--${tone}` : ''}" aria-hidden="true"></span>`;
export function journeyTone(stops) {
  return tones.find(tone => !stops.some(stop => stop.tone === tone))
    ?? tones[(tones.indexOf(stops.at(-1)?.tone) + 1) % tones.length];
}

export function journeyMapView(stops, selections, active) {
  return `<ol class="journey-map-rail">
    ${[{ id: '', title: '主基地', href: '#/journey' }, ...stops].map(stop => {
      const here = stop.href === active;
      return `<li class="route-stop">
        <a href="${esc(stop.href)}" ${here ? 'aria-current="location"' : ''} title="${esc(stop.title)}">
          ${stop.kind === 'galaxy' ? galaxyIcon(stop.tone) : stop.id ? planet(stop.tone) : '<span class="route-rocket" aria-hidden="true">🚀</span>'}
          <span class="route-stop-name">${esc(stop.title)}</span>
        </a>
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
      const href = stop?.href ?? (item.format === 'story' ? questionLink(item.id) : orbitLink(item));
      return `<li><a class="journey-suggestion surface" href="${esc(href)}" data-journey-stop="${esc(item.id)}" data-tone="${esc(tone)}">${galaxyIcon(tone)}<span>${esc(item.title)}</span></a></li>`;
    }).join('')}</ul>
  </section>`;
}

export function journeyView(flight, catalog, resume) {
  return `<div class="home-page">
    <header class="page-head">
      <h1>推荐与续读</h1>
      <div class="button-row">
        ${flight.stops.length ? '<button type="button" class="text-button" data-action="journey-clear-stops">清空航线</button>' : ''}
        <button type="button" class="secondary" data-action="journey-edit">${Object.keys(flight.selections).length ? '调整刘看山搭配' : '搭配刘看山'}</button>
      </div>
    </header>
    ${resume ? `<a class="resume-card surface" href="${esc(resume.href)}"><span><b>继续上次阅读</b><small>${esc(resume.label)}</small></span><span aria-hidden="true">→</span></a>` : ''}
    ${journeySuggestions(flight, catalog)}
    ${flight.note ? `<details class="saved-flight-note surface"><summary>上次留下的笔记</summary><p>${esc(flight.note)}</p></details>` : ''}
  </div>`;
}

export function continuationView(flight, catalog, id, person) {
  const analysis = storyContinuation(catalog, id, person, flight.stops);
  return `<section class="journey-suggestions story-continuation" aria-labelledby="story-continuation-title">
    <h2 id="story-continuation-title">沿这段经历，接着看</h2>
    ${analysis ? `<div class="continuation-context surface">
      <p class="eyebrow">AI 整理 · 答主写到的最后处境</p>
      <p>${esc(analysis.outcome)}</p>
      <ul aria-label="经历关键词">${analysis.keywords.map(keyword => `<li>${esc(keyword)}</li>`).join('')}</ul>
    </div>` : ''}
    ${analysis?.next.length ? `<p class="continuation-note">接下来读到的是其他知乎作者在类似处境中的经历。</p>
      <ul>${analysis.next.map(({item, href, label, question, reason}, index) => {
        const tone = tones[index % tones.length];
        return `<li><a class="journey-suggestion surface continuation-option" href="${esc(href)}" data-journey-stop="${esc(item.id)}" data-tone="${tone}">${galaxyIcon(tone)}
          <span><small>${esc(label)}</small><strong>${esc(question)}</strong><span>${esc(reason)}</span></span>
        </a></li>`;
      }).join('')}</ul>` : `<p class="continuation-note">${analysis?.next ? '这段经历已有的后续都在你的航线上。' : '这篇经历暂时没有核对过的下一站。'} <a class="back" href="#/plaza">浏览其他问题 →</a></p>`}
  </section>`;
}

export function setupView(flight, resume) {
  const { step, selections } = flight;
  const stage = flightSteps[step];
  return `<div class="setup-page">
    <div class="crumb"><a class="back" href="#/journey">← 推荐与续读</a></div>
    <header class="setup-preview">
      <div id="companion-preview">${companionView(selections)}</div>
      <h1>搭配刘看山</h1>
      <p class="sr-only" id="equipment-status" role="status"></p>
    </header>
    <section class="setup-form surface" aria-label="搭配选项">
      <ol class="setup-steps" aria-label="搭配步骤">${flightSteps.map((item, index) =>
        `<li ${index === step ? 'aria-current="step"' : ''} data-done="${Boolean(selections[item.id]) || index < step}">
          <button type="button" class="setup-step-btn" data-action="journey-goto" data-value="${index}">
            <span>${selections[item.id] ? '✓' : index + 1}</span>${item.label}
          </button>
        </li>`).join('')}</ol>
      <form id="journey-form">
        <fieldset>
          <legend id="journey-question" tabindex="-1">${stage.prompt}</legend>
          <p class="setup-hint">${stage.detail}</p>
          <div class="journey-options" role="group" aria-label="${stage.label}选项">${stage.options.map(option => `<label class="gear-option">
            <input type="radio" name="experience" value="${option.id}" ${selections[stage.id] === option.id ? 'checked' : ''} required>
            <span class="option-wearable">${wearable(stage.id, option)}</span>
            <span><strong>${option.label}</strong><small>${option.gear}</small></span>
          </label>`).join('')}</div>
          <p class="setup-scroll-hint">左右滑动查看更多选项</p>
        </fieldset>
        <div class="setup-actions button-row">
          ${step ? '<button type="button" class="secondary" data-action="journey-previous">上一步</button>' : ''}
          <button type="button" class="text-button" data-action="journey-skip">跳过这一步</button>
          <button class="primary" type="submit">${step === flightSteps.length - 1 ? '查看推荐故事' : '下一步'} <span aria-hidden="true">→</span></button>
        </div>
      </form>
      <div class="button-row setup-tools">
        <button type="button" class="text-button" data-action="journey-random">随机搭配</button>
        ${Object.keys(selections).length ? '<button type="button" class="text-button" data-action="journey-reset">清空装备</button>' : ''}
      </div>
    </section>
    <div class="button-row entry-links">
      <a class="back" href="#/plaza">直接探索七大星区（46 组平行议题）</a>
      <a class="back" href="#/custom">写下自己的问题</a>
      ${resume ? `<a class="back" href="${esc(resume.href)}" title="${esc(resume.label)}">继续上次阅读</a>` : ''}
    </div>
  </div>`;
}
