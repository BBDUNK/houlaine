import {atlasUniverse} from './atlasJourney.js';
import {showAtlas} from './atlasDialog.js';
import './styles/atlas.css';
import {bindAnswerReaders,loadOpenedAnswers} from './answerReader.js';
import './styles/tokens.css';
import { homeFocus, homeLead, productName } from './brand.js';
import './styles/app.css';
import './styles/compact-reader.css';
import './styles/step-controls.css';
import './styles/journey-launch.css';
import './styles/ask.css';
import { contextualQuestion, localMatches, questionText } from '../../shared/question-match.mjs';
import { recommendedQuestions } from './relatedQuestions.js';
import { asExploreCollections,sourceFamily } from '../../shared/explore-sources.mjs';
import { askView,isDemoSupported } from './views/askView.js';


import './styles/discovery.css';
import './styles/flight.css';
import './styles/knowledge-web.css';
import {mountKnowledgeWeb} from './knowledgeWeb.js';
import './styles/planets.css';
import './styles/journeys.css';
import './styles/courses.css';
import { branchLink, comparisonLink, parseHash, plazaLink, questionLink, readingLink } from './router.js';
import { advance, atChoice, forReading, reading } from './store.js';
import { copyInvitation, shareQuestion } from './share.js';
import { generateWorldline, generationAvailable } from './api.js';
import { plazaActiveFilters, plazaFilterFacets, plazaResults, plazaView } from './views/plazaView.js';
import { answersView } from './views/discoveryCards.js';
import { journeyEntryView, journeyMapView, journeyTone, journeyView, setupView } from './views/journeyView.js';
import { orbitView } from './views/orbitView.js';
import { makeCatalog } from './discovery.js';
import { addPlazaFacets, facetValues, plazaTagOptions, readPlazaFilters } from './plazaFacets.js';
import { chooseFlightOption, flightSteps, loadFlight, saveFlight } from './flight.js';
import { resolveActiveRouteIds } from './comparison.js';
import { choiceView } from './views/choiceView.js';
import { worldlineView } from './views/worldlineView.js';
import { comparisonView } from './views/comparisonView.js';
import { customView, fillExample } from './views/customView.js';
import { esc } from './views/common.js';
import { auditView } from './views/auditView.js';
import { notFoundView } from './views/notFoundView.js';
import { renderFlightMaps } from './flightLines.js';
import { networkContext, networkJumpReason } from './network.js';
import { networkView } from './views/networkView.js';
import { registerPath, resetTrail } from './journeyPath.js';
import { pickRandomGalaxy, randomView } from './views/randomView.js';
import { hotGroups } from './zhihuEditions.js';
import { bindStepTargets } from './stepNavigation.js';

const main = document.querySelector('main');
const journeyMap = document.querySelector('#journey-map');
const notice = document.querySelector('#notice');
const manual = document.querySelector('#manual');
const copyField = manual.querySelector('textarea');
const copyHelp = document.querySelector('#copy-help');
let questions, catalog, audit, page, question, collection, branch, personId, answerGender, state, noticeTimer, renderedLocation;
const flight = loadFlight();
let orbitReading = {};
let orbitPaused = false;
let mapComparePeople;
let comparisonPeople;
let comparisonReturn;
let plazaReturn = '#/plaza';
let plazaSection = '';
let availabilityCheck;
let mapLocation, mapSignature, explicitTrailChoice = false, pendingAccordion;
let hotData={}, fixedHot=[], randomPending=false, navigationSection='journey';
const ask={phase:'idle',input:'',about:'',};

const emptyFilters = readPlazaFilters(new URLSearchParams(), []);
let filters = { ...emptyFilters };
const locationKey = () => location.hash + '\n' + JSON.stringify(history.state?.houlaineReading ?? null);
const custom = { input: '', available: null, error: '', result: null, question: null, request: null, comparing: false, people: null, replayTimers: [], replaying: false };

function moveCompanion(portrait, from, jump = false) {
  if (!from?.width || !portrait?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const to = portrait.getBoundingClientRect();
  const x = from.left - to.left;
  const y = from.top - to.top;
  const scale = from.width / to.width;
  const frames = [{ transform: `translate(${x}px, ${y}px) scale(${scale})` }];
  if (jump) frames.push({ transform: `translate(${x / 2}px, ${y / 2 - 18}px) scale(1.12)` });
  frames.push({ transform: 'none' });
  portrait.animate(frames, { duration: 560, easing: 'cubic-bezier(.22, .72, .2, 1)' });
}

function positionMapCompanion() {
  if (journeyMap.hidden) return;
  const bounds = journeyMap.getBoundingClientRect();
  const node = journeyMap.querySelector('[aria-current="location"]').getBoundingClientRect();
  const companion = journeyMap.querySelector('.map-kanshan');
  const center = node.left + node.width / 2;
  companion.style.left = `${center - bounds.left}px`;
  companion.style.visibility = center > bounds.left && center < bounds.right ? '' : 'hidden';
}

function drawJourneyMap(stop, from) {
  const visible = page === 'recommendations' || Boolean(stop);
  journeyMap.hidden = !visible;
  if (!visible) { mapLocation = mapSignature = undefined; return; }

  const id = stop?.href ?? '#/journey';
  const changed = id !== mapLocation;
  const previousRail = journeyMap.querySelector('.journey-map-rail');
  const scroll = previousRail?.scrollLeft ?? 0;
  const origin = from ?? (changed && mapLocation !== undefined ? journeyMap.querySelector('.map-kanshan .voyager')?.getBoundingClientRect() : null);
  const signature = JSON.stringify([id,flight.stops,flight.selections]);
  if (signature === mapSignature) return;
  journeyMap.innerHTML = journeyMapView(flight.stops, flight.selections, id);
  const rail = journeyMap.firstElementChild;
  const current = rail.querySelector('[aria-current="location"]').parentElement;
  rail.scrollLeft = scroll;
  const bounds = rail.getBoundingClientRect();
  const node = current.getBoundingClientRect();
  if (node.left < bounds.left || node.right > bounds.right) rail.scrollLeft += node.left - bounds.left - (rail.clientWidth - node.width) / 2;
  positionMapCompanion();
  rail.addEventListener('scroll', positionMapCompanion, { passive: true });
  moveCompanion(journeyMap.querySelector('.map-kanshan .voyager'), origin, Boolean(origin && !from));
  mapLocation = id;
  mapSignature = signature;
}

function recordJourneyStop(topic, fork = false) {
  const href = topic.href ?? location.hash;
  const existing = flight.stops.find(stop=>stop.href===href);
  const tone = topic.tone ?? existing?.tone ?? journeyTone(flight.stops);
  return registerPath(flight,[{id:topic.id,href,title:topic.title,kind:topic.kind ?? 'galaxy',tone}],fork);
}

function recordReadingTrail(item, route, selectedPerson, fork) {
  const top = {id:item.id,href:branchLink(item),title:item.title,kind:'galaxy'};
  const steps = [top];
  if (route) {
    const group = {id:item.id,href:branchLink(item, route.id, answerGender),title:route.name,kind:'galaxy'};
    if (group.href !== top.href) steps.push(group);
    if (selectedPerson) steps.push({id:item.id,
      href:item.format === 'answers' ? branchLink(item,route.id,answerGender,selectedPerson.id) : readingLink(item,route,selectedPerson),
      title:selectedPerson.author,kind:'planet'});
  }
  const existingTone = flight.stops.find(stop=>stop.id===item.id)?.tone ?? journeyTone(flight.stops);
  return registerPath(flight,steps.map(node=>({...node,tone:existingTone})),fork);
}

function resetAtBase(event) {
  const link = event.target.closest('a');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.hash === '#/journey' && link.hash === location.hash) {
    resetTrail(flight);
    saveFlight(flight);
    draw(false);
  }
}

function draw(moveFocus = true, fromPortrait) {
  // Preserve the one page-rotating quote when the home card is replaced.
  const wisdom=document.querySelector('#site-wisdom');
  if(main.contains(wisdom))document.querySelector('.site-footer').prepend(wisdom);
  const footer=document.querySelector('.site-footer');
  footer.classList.toggle('site-footer--home',page==='home');
  const visited=flight.stops.slice(0,Math.max(0,flight.stops.findIndex(stop=>stop.href===flight.trailCursor))).map(stop=>stop.id);
  let title = '浏览故事';
  let networkStop;
  const forkTrail = explicitTrailChoice;
  explicitTrailChoice = false;
  const topic = page === 'question' && question
    ? { ...question, href: branch ? questionLink(question.id) + '/' + encodeURIComponent(branch) : questionLink(question.id), kind: 'galaxy' }
    : ['question', 'compare'].includes(page) ? question : ['orbit', 'answers'].includes(page) ? collection : null;
  if (page === 'home') {
    main.innerHTML = journeyEntryView(catalog);
    mountKnowledgeWeb(main);
    if(wisdom)main.querySelector('[data-home-wisdom]').append(wisdom);
    title = '首页';
  }
  if (page === 'recommendations') {
    main.innerHTML = journeyView(flight, catalog);
    title = '推荐与续读';
  }
  if (page === 'setup') {
    main.innerHTML = setupView(flight);
    title = `搭配刘看山 · 第 ${flight.step + 1} 步`;
  }
  if (page === 'plaza') {
    title='知识广场';
    main.innerHTML = plazaView(catalog.filter(item=>!item.isHot), filters, flight.selections, hotData, fixedHot);
  }
  if (page === 'ask') {
    title='我有想问的具体问题';
    main.innerHTML=askView(ask,{catalog});
  }
  if (page === 'random') {
    title='随机旅途';
    main.innerHTML=randomView(flight.selections);
  }
  if (page === 'answers') {
    main.innerHTML = answersView(collection, branch, personId, answerGender, { after:parseHash(location.hash).after, catalog, visited });
    title = collection.title;
  }
  if (page === 'orbit') {
    main.innerHTML = orbitView(collection, { branchId: branch, personId, gender: answerGender, flight, paused: orbitPaused,
      travel: orbitReading.travel, comparePeople: mapComparePeople });
    title = collection.title;
  }
  if (page === 'compare') {
    main.innerHTML = comparisonView(question, comparisonPeople);
    title = question.title + (question.routes.length >= 3 ? ` · ${question.routes.length} 线历程` : ' · 双线历程');
  }
  if (page === 'audit') { main.innerHTML = auditView(audit); title = 'AI 溯源工坊'; }
  if (page === 'missing') { main.innerHTML = notFoundView(); title = '未收录的问题'; }
  if (page === 'network') {
    const context = networkContext(parseHash(location.hash));
    const { galaxy, person, root, href } = context;
    const base = { id: `network:${galaxy.id}`, href: root, title: galaxy.title, kind: 'galaxy', tone: galaxy.tone };
    const galaxyStop = recordJourneyStop(base);
    networkStop = person ? recordJourneyStop({ ...base, href, title: `${person.author}的星球`, kind: 'planet' }) : galaxyStop;
    const verified=context.following.map(node=>({
      id:'network:'+node.id,title:node.title,href:'#/network/'+node.id,knownSources:node.people.map(p=>sourceFamily(p.source)),
      reason:networkJumpReason(person,node),
    }));
    const choices=context.next ? recommendedQuestions(base,person,null,catalog,visited,verified) : [];
    main.innerHTML = networkView({...context,choices});
    title = person?.title ?? galaxy.title;
  }
  if (page === 'question') {
    const readerRoute = parseHash(location.hash);
    main.innerHTML = state.routeId
      ? worldlineView(question, state, { person:readerRoute.person, after:readerRoute.after && readerRoute.person, questions, catalog, visited })
      : choiceView(question, { featured: true });
    title = question.title;
  }
  let stop = networkStop;
  if (page === 'question' && question) {
    const group = state.routeId ? reading(question,state).route : null;
    const person = group?.narrators.find(item=>item.id===parseHash(location.hash).person);
    stop = recordReadingTrail(question,group,person,forkTrail);
  } else if (page === 'answers' && collection) {
    const group = collection.branches.find(item=>item.id===branch);
    const direct = (group?.answers ?? []).find(item=>item.id===personId);
    const label = main.querySelector('details[open] .compact-author-text strong')?.textContent;
    const person = direct ?? (personId && label ? {id:personId,author:label} : null);
    stop = recordReadingTrail(collection,group,person,forkTrail);
  } else if (!stop && topic) stop = recordJourneyStop(topic,forkTrail);
  if (stop) saveFlight(flight);
  if (page === 'custom') {
    title = '我的专属世界线';
    if (custom.result) {
      const mode = custom.result.replay ? '演示回放 · 真实已核验知乎案例'
        : custom.result.mode === 'zhida' ? '知乎直答 · 引文已核验' : '知乎检索候选';
      const partial = custom.result.incomplete ? ' · 另一条线暂缺合适来源' : '';
      const view = custom.comparing ? comparisonView(question, custom.people, { custom: true })
        : state.routeId ? worldlineView(question, state, { custom:true, after:custom.readerAfter, questions, catalog, visited })
          : choiceView(question);
      main.innerHTML = (state.routeId ? '' : `<div class="custom-result-bar"><p>${esc(mode + partial)}</p>
        <button class="text-button" data-action="new-question">再问一个问题</button></div>`) + view;
    } else {
      const flagship = questions.find(q => q.id === 'grad-four-paths') ?? questions[0];
      main.innerHTML = customView(flagship, custom, flight.selections);
    }
  }
  document.title = page === 'home' ? productName + ' · ' + homeLead + homeFocus : title + ' · ' + productName;
  if (['home','setup','recommendations','ask'].includes(page)) navigationSection='journey';
  if (page==='plaza') navigationSection='plaza';
  if (page==='random') navigationSection='random';
  if (['home','setup','recommendations','plaza','random','ask'].includes(page)) {
    try { sessionStorage.setItem('zhitu-primary-section',navigationSection); } catch {}
  }
  const active = page==='audit' ? 'nav-audit' : 'nav-'+navigationSection;
  for (const item of document.querySelectorAll('.masthead nav a, #nav-audit')) {
    if (item.id === active && page !== 'missing') item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  for (const link of main.querySelectorAll('[data-return-plaza]')) link.setAttribute('href', plazaReturn);
  renderFlightMaps(main);
  bindStepTargets(main, flight.stops, stop?.href, navigationSection === 'plaza' ? plazaReturn : '#/journey');
  drawJourneyMap(stop, fromPortrait);
  if (moveFocus && page !== 'setup' && page !== 'recommendations') main.firstElementChild?.classList.add('course-arrival');
  if (moveFocus) { main.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); }
  delete orbitReading.previous;
  delete orbitReading.travel;
  loadOpenedAnswers(main,{offline:true});
  renderedLocation = locationKey();
}

function setReadingHistory(next, push = false, keepStop = false) {
  const { route, narrator, scene } = reading(question, next);
  const url = page === 'question' && scene ? readingLink(question, route, narrator, scene) : '';
  const saved = { houlaineReading: next };
  if (keepStop && page === 'question') saved.journeyStopHref = history.state?.journeyStopHref ?? location.hash;
  history[push ? 'pushState' : 'replaceState'](saved, '', url);
}

function navigate(moveFocus, saved) {
  const previousPage = page;
  const previousCollection = collection;
  const previousBranch = branch;
  const previousPerson = personId;
  const previousQuestion = question;
  const previousComparison = comparisonReturn;
  const route = parseHash(location.hash);
  const entryPortrait = previousPage === 'home' && route.page === 'setup'
    ? main.querySelector('.journey-entry-portrait .voyager')?.getBoundingClientRect() : previousPage === 'setup' && route.page === 'recommendations'
      ? main.querySelector('.companion-portrait .voyager')?.getBoundingClientRect() : previousPage === 'random' && ['question','answers'].includes(route.page)
        ? main.querySelector('.random-voyager .voyager')?.getBoundingClientRect() : null;
  if (route.page === 'setup' && previousPage !== 'setup') {
    flight.step = 0;
    flight.done = false;
    flight.selections = {};
    saveFlight(flight);
  }
  if (route.page === 'home' || route.page === 'recommendations' && previousPage !== 'recommendations') {
    resetTrail(flight);
    saveFlight(flight);
  }
  if (route.legacy) {
    const canonical = questionLink(route.id) + (route.branch ? '/' + encodeURIComponent(route.branch) : '');
    history.replaceState(history.state, '', canonical);
  }
  if(route.page==='ask'){
    const about=typeof route.about==='string'?route.about.trim().replace(/\s+/g,' ').slice(0,160):'';
    if(ask.about!==about || ask.topic!==route.topic || ask.fromBranch!==route.fromBranch || previousPage!=='ask'){

      Object.assign(ask,{phase:'idle',about,topic:route.topic,fromBranch:route.fromBranch,input:'',error:null});
    }
    if(previousPage!== 'ask' && !ask.input)try{
      const draft=sessionStorage.getItem('zhitu-ask-draft');
      if(draft) { ask.input=questionText(draft);sessionStorage.removeItem('zhitu-ask-draft'); }
    }catch{}
  }
  if (route.page !== 'custom') {
    if (custom.request) { custom.request.abort(); custom.request = null; }
    clearCustomReplay();
  }
  if (route.page === 'plaza') {
    filters = readPlazaFilters(route.filters,catalog.filter(item=>!item.isHot));
    plazaSection = route.filters.get('section')==='featured' ? 'featured' : '';
    plazaReturn = plazaLink({...filters,section:plazaSection});
    if (route.filters.has('threads') || route.filters.has('gender')) {
      history.replaceState(history.state, '', plazaReturn);
    }
  }
  question = route.page === 'custom' ? custom.question : questions.find(item => item.id === route.id);
  if (previousPage === 'compare' && route.page === 'question' && route.branch && question === previousQuestion) {
    comparisonReturn = comparisonLink(previousQuestion, comparisonPeople);
  } else if (previousPage === 'orbit' && route.page === 'question' && route.branch && question?.id === previousCollection?.id && mapComparePeople) {
    const people = new URLSearchParams(mapComparePeople);
    people.set('_route', route.branch);
    if (route.person) people.set(route.branch, route.person);
    comparisonReturn = comparisonLink(question, people);
  } else if (route.page !== 'question' || question !== previousQuestion || !route.branch) comparisonReturn = null;
  collection = ['answers', 'orbit'].includes(route.page)
    ? catalog.find(item => item.id === route.id && (route.page === 'orbit' || item.format === 'answers')) : null;
  if (route.page === 'orbit' && previousQuestion?.id === route.id && previousPage === 'compare') {
    mapComparePeople = comparisonPeople;
  } else if (route.page === 'orbit' && previousQuestion?.id === route.id && previousComparison) {
    mapComparePeople = parseHash(previousComparison).people;
  } else if (route.page !== 'orbit' || previousPage !== 'orbit' || collection !== previousCollection) {
    mapComparePeople = null;
  }
  branch = route.branch ?? (route.page==='answers' && collection?.readingMode ? collection.branches[0]?.id : undefined);
  personId = route.person;
  answerGender = route.gender;
  comparisonPeople = route.people;
  page = route.page;
  if(page!=='random') randomPending=false;
  if (page === 'network' && !networkContext(route)) page = 'missing';
  if (page === 'compare' && !question) page = 'missing';
  if ((page === 'question' && (!question || branch && !question.routes.some(item => item.id === branch))) ||
      (['answers', 'orbit'].includes(page) && (!collection || branch && !collection.branches.some(item => item.id === branch)))) page = 'missing';
  state = atChoice(question?.id ?? null);
  orbitReading = {};
  if (page === 'question' && branch) {
    state = advance(question, state, 'choose', branch);
    const entry = reading(question, state).route;
    const personIndex = entry?.narrators.findIndex(person => person.id === route.person) ?? -1;
    if (personIndex >= 0) state = { ...state, narratorIndex: personIndex };
    const sceneIndex = reading(question, state).narrator?.scenes.findIndex(scene => scene.stage === route.stage) ?? -1;
    if (sceneIndex >= 0) state = { ...state, sceneIndex };
  }
  if (question && saved?.questionId === question.id && reading(question, saved).scene) state = saved;
  if (['orbit', 'recommendations', 'compare'].includes(previousPage) && (state.routeId || page === 'answers')) {
    orbitReading.travel = 'landing';
  }
  if (manual.open) manual.close();
  notice.textContent = '';
  const sameMap = previousPage === 'orbit' && page === 'orbit' && previousCollection === collection;
  if (sameMap && (previousBranch !== branch || previousPerson !== personId)) orbitReading.travel = 'jump';
  if (previousPage === 'answers' && page === 'answers' && previousCollection === collection && previousPerson !== personId) {
    orbitReading.travel = 'jump';
    orbitReading.previousPerson = previousPerson;
  }
  const accordion = pendingAccordion;
  pendingAccordion = null;
  draw(moveFocus && !sameMap && !accordion, entryPortrait);
  if (accordion) {
    window.scrollTo({top:accordion.y,behavior:'instant'});
    const card = [...main.querySelectorAll('.compact-answer')].find(item=>item.dataset.authorId===accordion.id);
    card?.querySelector('summary')?.focus({preventScroll:true});
  }
  if (page === 'setup' && entryPortrait?.width && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    moveCompanion(main.querySelector('.companion-portrait .voyager'), entryPortrait);
    main.querySelector('.setup-form').animate?.([{ opacity: 0 }, { opacity: 1 }],
      { duration: 260, delay: 190, fill: 'backwards', easing: 'ease-out' });
  }
  if (page === 'plaza') {
    if (Number.isFinite(history.state?.plazaScroll)) {
      window.scrollTo({ top: history.state.plazaScroll, behavior: 'instant' });
    } else if (route.filters.get('section') === 'featured') {
      const heading = main.querySelector('#plaza-featured-title');
      const topbarBottom = document.querySelector('.topbar').getBoundingClientRect().bottom;
      const top = window.scrollY + heading.getBoundingClientRect().top - topbarBottom - 12;
      heading.focus({ preventScroll: true });
      window.scrollTo({ top, behavior: 'instant' });
    }
  }
  if (page === 'compare' && comparisonPeople.has('_stage')) {
    showComparisonStage(comparisonPeople.get('_stage'), moveFocus);
  }
  if (sameMap && moveFocus) {
    const selected = personId ? '.galaxy-planet[aria-current]' : '.galaxy-option[aria-current]';
    main.querySelector(selected)?.focus({ preventScroll: true });
  }
  if (page === 'custom' && !custom.result && custom.available === null) checkAvailability();
}

async function checkAvailability() {
  if (availabilityCheck) return;
  availabilityCheck = generationAvailable();
  custom.available = null;
  syncGenerationForm();
  custom.available = await availabilityCheck;
  availabilityCheck = null;
  syncGenerationForm();
}

function clearCustomReplay() {
  for (const id of custom.replayTimers) clearTimeout(id);
  custom.replayTimers = [];
  custom.replaying = false;
}

function syncGenerationForm(message = '') {
  const form = main.querySelector('#custom-form');
  if (!form) return;
  const running = Boolean(custom.request) || Boolean(custom.replaying);
  const [submit, replay, cancel, retry] = [
    form.querySelector('[type=submit]'),
    form.querySelector('[data-action=custom-replay]'),
    form.querySelector('[data-action=custom-cancel]'),
    form.querySelector('[data-action=custom-check]')
  ];
  form.elements.question.readOnly = running;
  form.dataset.generating = String(running);
  for (const button of form.querySelectorAll('[data-example]')) button.disabled = running;
  submit.disabled = running || custom.available !== true;
  if (replay) replay.hidden = running || custom.available !== false;
  cancel.hidden = !running;
  retry.hidden = running || custom.available !== false;
  main.querySelector('#generation-status').textContent = message || custom.error ||
    (custom.available === null ? '正在检查知乎连接…' : custom.available === false ? '当前为离线演示模式，可点击「回放真实生成演示」体验完整生成流程，或先看精选星系。' : '');
}

function showNotice(text) {
  clearTimeout(noticeTimer);
  notice.textContent = text;
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 3200);
}

function showCopiedNotice() {
  showNotice('已复制邀请文案和岔路口链接');
}

function setAuditHighlight(idx) {
  for (const el of main.querySelectorAll('#audit-workbench [data-audit-idx]')) {
    el.classList.toggle('is-focused', idx >= 0 && Number(el.dataset.auditIdx) === idx);
  }
}

function runCustomReplay() {
  if (custom.request || custom.replaying) return;
  const flagship = questions.find(q => q.id === 'grad-four-paths') ?? questions[0];
  if (!flagship) return;
  custom.error = '';
  custom.replaying = true;
  syncGenerationForm('01 正在拆解平行选择分叉…');
  const steps = [
    [600, '02 正在并行调用知乎搜索（zhihu_search）检索真实亲历…'],
    [1300, '03 正在通过知乎直答（zhida-fast-1p5）提炼时间节点并过滤假设句…'],
    [2000, '04 正在逐字校验中文原句与知乎出处…'],
    [2600, null]
  ];
  custom.replayTimers = steps.map(([ms, msg]) => setTimeout(() => {
    if (!custom.replaying) return;
    if (msg) {
      syncGenerationForm(msg);
    } else {
      clearCustomReplay();
      custom.result = { mode: 'zhida', replay: true, worldline: flagship };
      custom.question = question = flagship;
      custom.people = new URLSearchParams();
      custom.comparing = true;
      state = atChoice(question.id);
      draw(true);
      showNotice('演示回放完成：已展开 4 线核验平行航线');
    }
  }, ms));
}

async function onAction(event) {
  const stepButton=event.target.closest('button[data-step-target]');
  if(stepButton && !stepButton.disabled){
    location.hash = stepButton.dataset.stepTarget;
    return;
  }
  const plain = !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  const newDestination = event.target.closest('a.compact-galaxy, a[data-journey-stop], .plaza-hot-list a, .topic-card-link');
  if (plain && newDestination) {
    explicitTrailChoice = true;
    if (newDestination.hash.startsWith('#/network/')) {
      try { sessionStorage.setItem('zhijing-explicit-network-choice',newDestination.hash); } catch {}
    }
  }
  const summary = event.target.closest('.compact-answer > summary');
  const card = summary?.parentElement;
  if (plain && card?.dataset.planetHref) {
    event.preventDefault();
    pendingAccordion = {id:card.dataset.authorId,y:window.scrollY};
    if (card.open) {
      location.hash = card.dataset.galaxyHref;
    } else {
      explicitTrailChoice = true;
      location.hash = card.dataset.planetHref;
    }
    return;
  }
  if (page === 'plaza' && event.target.closest('.topic-card-link, .plaza-hot-list a')) {
    history.replaceState({ plazaScroll: window.scrollY }, '');
  }
  const auditCard = event.target.closest('.audit-event-card');
  if (auditCard) {
    setAuditHighlight(Number(auditCard.dataset.auditIdx));
    return;
  }
  const example = event.target.closest('button[data-example]');
  if (example) {
    fillExample(example.form, Number(example.dataset.example));
    custom.input = example.form.elements.question.value;
    return;
  }
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if(action==='generate-atlas'){
    if(page==='custom'&&question&&custom.readerAfter){
      const {route}=reading(question,state);
      const reader=route?.narrators.find(person=>person.id===custom.readerAfter);
      if(reader){
        const stops=[{id:question.id,href:'#/custom?topic',title:question.title,kind:'galaxy'},
          {id:question.id,href:'#/custom?person',title:reader.author,kind:'planet'}];
        void showAtlas({stops,trailCursor:stops[1].href,selections:flight.selections},undefined,atlasUniverse(catalog));return;
      }
    }
    void showAtlas(flight,undefined,atlasUniverse(catalog));return;
  }

  if (action === 'toggle-hot-topics' && page === 'plaza') {
    const expanded = button.getAttribute('aria-expanded') === 'false';
    const list = main.querySelector('#plaza-hot-list');
    for (const item of list.querySelectorAll('[data-extra-hot]')) item.hidden = !expanded;
    button.setAttribute('aria-expanded', String(expanded));
    button.textContent = expanded ? '收起热点' : button.dataset.openLabel;
    if (!expanded) button.scrollIntoView({ block: 'nearest' });
    return;
  }

  if(action==='launch-random' && page==='random'){
    if(randomPending)return;
    let previous;
    try { previous=sessionStorage.getItem('zhitu-last-random'); } catch {}
    const target=pickRandomGalaxy(catalog.filter(item=>!item.isHot),previous);
    if(!target)return;
    randomPending=true;
    const panel=main.querySelector('.random-journey');
    panel.classList.add('is-launching');
    panel.querySelector('.random-status').textContent='刘看山正在出发…';
    button.disabled=true;
    window.setTimeout(()=>{
      if(page!=='random'||location.hash!=='#/random')return;
      try { sessionStorage.setItem('zhitu-last-random',target.id); } catch {}
      resetTrail(flight);
      saveFlight(flight);
      location.hash=target.href;
    },matchMedia('(prefers-reduced-motion: reduce)').matches?0:380);
    return;
  }
  if (action === 'journey-clear-stops') {
    resetTrail(flight);
    saveFlight(flight);
    draw();
    return;
  }
  if (action === 'journey-edit') {
    flight.step = 0;
    saveFlight(flight);
    location.hash = '#/setup';
    return;
  }
  if (action === 'mascot-help') {
    main.querySelector('#setup-mascot-dialog')?.showModal();
    return;
  }
  if (action === 'journey-goto') {
    const target=Math.min(flightSteps.length-1,Math.max(0,Number(button.dataset.value)||0));
    if(flightSteps.slice(0,target).some(item=>!flight.selections[item.id]))return;
    flight.step = target;
    drawJourneyStep();
    return;
  }
  if (action === 'journey-previous') {
    flight.step = Math.max(0, flight.step - 1);
    drawJourneyStep();
    return;
  }
  if (action === 'clear-filters') {
    filters = { ...emptyFilters };
    savePlazaLocation();
    draw(false);
    main.querySelector('#plaza-filters input').focus({ preventScroll: true });
    return;
  }
  if (action === 'plaza-facet' || action === 'remove-plaza-filter') {
    const {field,value} = button.dataset;
    if (field==='tag' || field==='reading') {
      const selected = facetValues(filters[field]);
      filters[field] = selected.includes(value) ? selected.filter(id=>id!==value).join(',') : [...selected,value].join(',');
    } else {
      filters[field] = '';
      const control = main.querySelector('#plaza-filters').elements[field];
      if (control) control.value = '';
      if (field==='category') filters.tag = '';
    }
    refreshPlaza();
    const replacement = [...main.querySelectorAll('[data-action="plaza-facet"]')].find(chip=>chip.dataset.field===field && chip.dataset.value===value);
    (replacement ?? main.querySelector('#plaza-filters input'))?.focus({preventScroll:true});
    return;
  }
  if (action === 'orbit-motion') {
    orbitPaused = !orbitPaused;
    button.setAttribute('aria-pressed', String(orbitPaused));
    button.textContent = orbitPaused ? '恢复运转' : '暂停运转';
    main.querySelector('.galaxy-map').dataset.paused = String(orbitPaused);
    return;
  }
  if (action === 'custom-check') {
    custom.error = '';
    checkAvailability();
    main.querySelector('#custom-form textarea')?.focus();
    return;
  }
  if (action === 'custom-replay') {
    runCustomReplay();
    return;
  }
  if (action === 'custom-cancel') {
    custom.request?.abort();
    custom.request = null;
    clearCustomReplay();
    syncGenerationForm('已取消，可以修改问题后重试。');
    main.querySelector('#custom-form textarea')?.focus();
    return;
  }
  if (action === 'new-question') {
    custom.result = custom.question = question = null;
    custom.comparing = false;
    custom.people = null;
    state = atChoice(null);
    history.replaceState({}, '');
    draw();
    main.querySelector('#custom-form textarea')?.focus();
    return;
  }
  if (!question) return;
  if (action === 'compare-toggle-lane') {
    const people = page === 'custom' ? custom.people : comparisonPeople;
    const allIds = question.routes.map(r => r.id);
    const current = resolveActiveRouteIds(question, people);
    const targetId = button.dataset.route;
    let next;
    if (current.includes(targetId)) {
      if (current.length <= 2) { showNotice('至少保留两条世界线进行对照'); return; }
      next = current.filter(id => id !== targetId);
    } else {
      next = allIds.filter(id => current.includes(id) || id === targetId);
    }
    if (next.length === allIds.length) people.delete('_lanes');
    else people.set('_lanes', next.join(','));
    if (page === 'compare') history.replaceState({}, '', comparisonLink(question, people));
    draw(false);
    return;
  }
  if (action === 'compare-all-lanes') {
    const people = page === 'custom' ? custom.people : comparisonPeople;
    people.delete('_lanes');
    if (page === 'compare') history.replaceState({}, '', comparisonLink(question, people));
    draw(false);
    return;
  }
  if (action === 'compare-swap-gap') {
    const people = page === 'custom' ? custom.people : comparisonPeople;
    people.set(button.dataset.route, button.dataset.person);
    if (page === 'compare') history.replaceState({}, '', comparisonLink(question, people));
    draw(false);
    showNotice('已为你切换记录该阶段的同路答主');
    return;
  }
  if (action === 'compare-stage') {
    const track = button.closest('.atlas-track');
    const trackIndex = track ? [...track.parentElement.children].indexOf(track) : -1;
    rememberComparisonStage(button.dataset.value);
    draw(false);
    if (trackIndex >= 0) main.querySelectorAll('.atlas-track')[trackIndex].querySelector('[aria-current="step"]')?.focus({ preventScroll: true });
    else showComparisonStage(button.dataset.value);
    return;
  }
  if (page === 'custom' && (action === 'reader-next' || action === 'reader-return')) {
    custom.readerAfter = action === 'reader-next' ? button.dataset.author : null;
    draw();
    return;
  }
  if (action === 'custom-compare') {
    custom.comparing = true;
    state = atChoice(question.id);
    draw();
    return;
  }
  if (action === 'compare-read' && page === 'custom') {
    const route = question.routes.find(item => item.id === button.dataset.route);
    const narratorIndex = route.narrators.findIndex(item => item.id === button.dataset.person);
    const sceneIndex = route.narrators[narratorIndex].scenes.findIndex(item => item.stage === button.dataset.stage);
    custom.comparing = false;
    orbitReading = { travel: 'landing' };
    state = { questionId: question.id, routeId: route.id, narratorIndex, sceneIndex };
    draw();
    return;
  }
  if (action === 'flight-return' && orbitReading.back?.questionId === question.id) {
    const departed = state;
    state = orbitReading.back;
    orbitReading = { message: '已返回刚才的着陆点', travel: 'jump', previous: departed };
    setReadingHistory(state);
    drawReadingArrival();
    return;
  }
  if (action === 'share') {
    const context = state;
    const result = await shareQuestion(question, location, navigator);
    if (context !== state) return;
    if (result.status === 'copied') {
      showCopiedNotice();
    } else if (result.status === 'manual') {
      copyField.value = result.invitation;
      copyHelp.hidden = true;
      manual.showModal();
      copyField.focus();
      copyField.select();
    }
    return;
  }
  if (action === 'choose-again') {
    if (page === 'question') {
      history.replaceState({}, '', questionLink(question.id));
      navigate(true);
      return;
    }
    state = atChoice(question.id);
    custom.comparing = false;
    history.replaceState({}, '');
    draw(true);
    return;
  }
  const updated = advance(question, state, action, button.dataset.route ?? button.dataset.value);
  if (updated === state) return;
  const leap = state.routeId && (updated.routeId !== state.routeId || updated.narratorIndex !== state.narratorIndex);
  if (leap) {
    const destination = reading(question, updated);
    const aligned = destination.scene.stage === reading(question, state).scene.stage;
    const landing = `已在${destination.narrator.author}的星球着陆 · ${destination.scene.stage}`;
    orbitReading = { back: state, travel: 'jump', previous: state,
      message: aligned || action === 'cross' || action === 'next-story' ? landing : landing + '，这位答主未讲到之前的阶段' };
  } else {
    orbitReading = { back: orbitReading.back, previous: state };
  }
  if (action === 'choose') {
    custom.comparing = false;
    custom.readerAfter = null;
    orbitReading.travel = 'landing';
    setReadingHistory(updated, true);
  } else if (updated.routeId) {
    setReadingHistory(updated, false, action === 'next' || action === 'previous');
  }
  state = updated;
  if (leap || ['jump', 'next', 'previous'].includes(action)) {
    drawReadingArrival();
    return;
  }
  draw(action === 'choose');
}

function drawReadingArrival() {
  draw(false);
  const heading = main.querySelector('.scene-stage h1');
  heading?.focus({ preventScroll: true });
  main.querySelector('.planet-scene')?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

function rememberComparisonStage(index) {
  if (page === 'custom') {
    custom.people.set('_stage', index);
    return;
  }
  comparisonPeople.set('_stage', index);
  history.replaceState({}, '', comparisonLink(question, comparisonPeople));
  loadOpenedAnswers(main,{offline:true});
  renderedLocation = locationKey();
}

function showComparisonStage(index, focus = true) {
  const heading = document.getElementById('journey-stop-' + index);
  if (focus) heading?.focus({ preventScroll: true });
  if (!heading) return;
  const top = heading.getBoundingClientRect().top;
  if (top < document.querySelector('.topbar').offsetHeight + 8 || top > innerHeight * .55) {
    heading.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
}

function onKeydown(event) {
  if (!question || manual.open) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const inCompare = page === 'compare' || (page === 'custom' && custom.comparing);
  if (inCompare && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
    const people = page === 'custom' ? custom.people : comparisonPeople;
    const total = main.querySelectorAll('.atlas-track:first-of-type .atlas-step').length;
    if (!total) return;
    const cur = Math.min(total - 1, Math.max(0, Number(people.get('_stage')) || 0));
    const next = cur + (event.key === 'ArrowRight' ? 1 : -1);
    if (next >= 0 && next < total) {
      event.preventDefault();
      rememberComparisonStage(String(next));
      draw(false);
    }
    return;
  }
  if (!state?.routeId || (custom.comparing && page === 'custom')) return;
  if (event.key === 'ArrowRight') {
    const updated = advance(question, state, 'next');
    if (updated !== state) {
      event.preventDefault();
      orbitReading = { back: orbitReading.back, previous: state };
      setReadingHistory(updated, false, true);
      state = updated;
      drawReadingArrival();
    }
  } else if (event.key === 'ArrowLeft') {
    const updated = advance(question, state, 'previous');
    if (updated !== state) {
      event.preventDefault();
      orbitReading = { back: orbitReading.back, previous: state };
      setReadingHistory(updated, false, true);
      state = updated;
      drawReadingArrival();
    }
  }
}

function drawJourneyStep() {
  if (flight.step >= flightSteps.length) {
    flight.done = true;
    saveFlight(flight);
    location.hash = '#/journey';
    return;
  }
  saveFlight(flight);
  draw();
  main.querySelector('#journey-question')?.focus({ preventScroll: true });
}

function updateFilters(form) {
  for (const key of ['query','category','sort']) filters[key] = form.elements[key].value;
  const options = plazaTagOptions(catalog.filter(item=>!item.isHot),filters.category);
  filters.tag = facetValues(filters.tag).filter(id=>Object.hasOwn(options,id)).join(',');
  refreshPlaza();
}

function refreshPlaza() {
  savePlazaLocation();
  const publicCatalog = catalog.filter(item=>!item.isHot);
  main.querySelector('#plaza-facets').innerHTML = plazaFilterFacets(publicCatalog,filters);
  main.querySelector('#plaza-active-filters').innerHTML = plazaActiveFilters(publicCatalog,filters);
  main.querySelector('#plaza-results').innerHTML = plazaResults(publicCatalog,filters,flight.selections);
  loadOpenedAnswers(main,{offline:true});
}

function savePlazaLocation() {
  plazaReturn = plazaLink({...filters,section:plazaSection});
  history.replaceState({}, '', plazaReturn);
  renderedLocation = locationKey();
}

function showAskResult(){
  if(page!=='ask')return;
  draw(false);
  main.querySelector(ask.phase==='local'?'.ask-context-choice a':'#ask-result')?.focus({preventScroll:true});
}
function runAsk(input) {
  ask.input=questionText(input);
  if(ask.input.length<4){
    Object.assign(ask,{phase:'error',error:'再写具体一点，或从下方选择一个问题。'});
    showAskResult();return;
  }
  const query=contextualQuestion(ask.input,ask.about);
  const context=questionText(ask.about);
  const scope=catalog.filter(item=>isDemoSupported(item)&&(!context||ask.input===context||questionText(item.title)!==context));
  const matches=localMatches(query,scope);
  Object.assign(ask,{phase:matches.length?'local':'demo_miss',items:matches,error:null});
  showAskResult();
}
async function onSubmit(event) {
  if(event.target.id==='ask-form'){
    event.preventDefault();
    await runAsk(event.target.elements.question.value);
    return;
  }
  if (event.target.id === 'journey-form') {
    event.preventDefault();
    const stage = flightSteps[flight.step];
    const value = event.submitter?.name === 'experience' ? event.submitter.value : null;
    if (!stage || !chooseFlightOption(flight.selections,stage,value)) return;
    flight.step += 1;
    drawJourneyStep();
    return;
  }
  if (event.target.id === 'flight-note-form') {
    event.preventDefault();
    flight.note = event.target.elements.note.value.trim().slice(0, 160);
    saveFlight(flight);
    event.target.querySelector('[role="status"]').textContent = flight.note ? '已保存在这台设备' : '已清空记录';
    return;
  }
  if (event.target.id === 'plaza-filters') {
    event.preventDefault();
    updateFilters(event.target);
    return;
  }
  if (event.target.id !== 'custom-form') return;
  event.preventDefault();
  if (custom.request || custom.available !== true) return;
  const form = event.target;
  const field = form.elements.question;
  custom.input = field.value.trim();
  field.value = custom.input;
  if (!custom.input) { field.reportValidity(); return; }
  custom.error = '';
  const request = new AbortController();
  custom.request = request;
  const timeout = setTimeout(() => request.abort(), 40000);
  syncGenerationForm('正在分析问题…');
  try {
    const result = await generateWorldline(custom.input, message => {
      if (custom.request === request) syncGenerationForm(message);
    }, request.signal);
    if (custom.request !== request) return;
    custom.result = result;
    custom.question = question = forReading(result.worldline);
    custom.people = new URLSearchParams();
    custom.comparing = false;
    state = atChoice(question.id);
    draw();
  } catch (error) {
    if (custom.request !== request) return;
    custom.error = error.name === 'AbortError' ? '生成暂时超时，请稍后重试。' : error.message;
  } finally {
    clearTimeout(timeout);
    if (custom.request === request) {
      custom.request = null;
      syncGenerationForm();
    }
  }
}

async function load(name) {
  const response = await fetch(import.meta.env.BASE_URL + 'data/' + name + '.json');
  if (!response.ok) throw new Error(name);
  return response.json();
}

async function start() {
  try {
    const [stories, auditSample, answerCollections, snapshot, edition, samples, archive, archiveGuides, relationships] = await Promise.all([
      load('worldlines'), load('audit-sample'), load('answer-collections'),
      load('hot-snapshot').catch(()=>null), load('zhihu-edition').catch(()=>null), load('knowledge-samples').catch(()=>null), load('explore-archive').catch(()=>({groups:[]})), load('archive-reading-guides').catch(()=>({})), load('relationship-exploration').catch(()=>({collections:[]})),
    ]);
    hotData=snapshot ?? {};
    fixedHot=hotGroups(hotData,edition?.hotAnswers);
    questions = stories.worldlines.map(forReading);
    catalog = makeCatalog(questions, [...answerCollections.collections,...(edition?.collections??[]),...(samples?.collections??[]),...asExploreCollections(archive.groups,{guides:archiveGuides}),...(relationships.collections??[]),...fixedHot]).map(addPlazaFacets);
    flight.stops = flight.stops.flatMap(stop => {
      if (!stop || typeof stop.href !== 'string' || !stop.href.startsWith('#/')) return [];
      const route = parseHash(stop.href);
      if (route.page === 'network') return networkContext(route) ? [stop] : [];
      const item = catalog.find(entry => entry.id === stop.id);
      return item && route.id === item.id ? [{ ...stop, title: typeof stop.title === 'string' ? stop.title : item.title }] : [];
    });
    if (!flight.stops.some(stop=>stop.href===flight.trailCursor)) flight.trailCursor=null;
    audit = auditSample;
    try { navigationSection=sessionStorage.getItem('zhitu-primary-section') || 'journey'; } catch {}
    navigate(false, history.state?.houlaineReading);
    const syncHistory = () => {
      if (locationKey() !== renderedLocation) navigate(true, history.state?.houlaineReading);
    };
    window.addEventListener('hashchange', syncHistory);
    window.addEventListener('popstate', syncHistory);
    window.addEventListener('keydown', onKeydown);
    window.addEventListener('resize', positionMapCompanion);
    bindAnswerReaders(main,{offline:true});
    main.addEventListener('click', onAction);
    journeyMap.addEventListener('click', resetAtBase);
    main.addEventListener('submit', onSubmit);
    main.addEventListener('change', event => {
      const select = event.target;
      if (select.dataset.compareRoute) {
        const people = page === 'custom' ? custom.people : comparisonPeople;
        people.set(select.dataset.compareRoute, select.value);
        if (page === 'compare') history.replaceState({}, '', comparisonLink(question, people));
        draw(false);
        document.getElementById(select.id)?.focus({ preventScroll: true });
        return;
      }
      const form = event.target.form;
      if (form?.id === 'plaza-filters' && event.target.tagName === 'SELECT') updateFilters(form);
    });
    main.addEventListener('mouseover', event => {
      const card = event.target.closest('.audit-event-card');
      if (card) setAuditHighlight(Number(card.dataset.auditIdx));
    });
    main.addEventListener('mouseout', event => {
      if (event.target.closest('.audit-event-card') && !event.relatedTarget?.closest('.audit-event-card')) {
        setAuditHighlight(-1);
      }
    });
    main.addEventListener('input', event => {
      if (event.target.form?.id === 'plaza-filters' && event.target.name === 'query') updateFilters(event.target.form);
      if (event.target.form?.id === 'custom-form' && event.target.name === 'question') custom.input = event.target.value;
    });
  } catch {
    main.innerHTML = '<section class="empty surface problem-page"><h1>世界线暂时加载失败</h1><p>请检查网络连接，再重新加载。</p><button class="primary">重新加载</button></section>';
    main.querySelector('button').onclick = () => location.reload();
  }
}

manual.addEventListener('click', event => {
  if (event.target !== manual) return;
  const box = manual.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) manual.close();
});

document.querySelector('#retry-copy').addEventListener('click', async () => {
  if (await copyInvitation(copyField.value, navigator)) {
    if (manual.open) manual.close();
    showCopiedNotice();
  } else if (manual.open) {
    copyHelp.textContent = '当前浏览器未开放剪贴板。请长按上方文字手动复制。';
    copyHelp.hidden = false;
    copyField.focus();
    copyField.select();
  }
});

document.querySelector('#skip').onclick = event => { event.preventDefault(); main.focus(); };
start();