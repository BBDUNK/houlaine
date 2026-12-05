import './styles/exploration.css';
import {attachCarry,carryFor,indexExperiences,liveRequestContext,reportRows,readPathSnapshot,savePathSnapshot,clearPathSnapshot} from './exploration.js';
import {explorationReport} from './views/explorationView.js';
import {bindAnswerReaders,loadOpenedAnswers} from './answerReader.js';
import './styles/tokens.css';
import { homeFocus, homeLead, productName } from './brand.js';
import './styles/app.css';
import './styles/compact-reader.css';
import './styles/step-controls.css';
import './styles/journey-launch.css';
import './styles/ask.css';
import { contextualQuestion, localMatches, questionText } from '../../shared/question-match.mjs';
import { askView } from './views/askView.js';
import { sampleFromPayload } from '../../shared/ask-schema.mjs';
import { getSamples, saveSample, sampleAsCollection } from './askFlight.js';
import './styles/discovery.css';
import './styles/flight.css';
import './styles/planets.css';
import './styles/journeys.css';
import './styles/courses.css';
import './styles/visual-scenes.css';
import './styles/kanshan-motion.css';
import './styles/visual-language.css';
import './styles/reader-revision.css';
import {createReaderContinue} from './readerContinue.js';
import {createKanshanMotion} from './kanshanMotion.js';
import {bindGalaxyScenes} from './views/galaxyScene.js';
import { branchLink, comparisonLink, parseHash, plazaLink, questionLink, readingLink } from './router.js';
import { advance, atChoice, forReading, reading } from './store.js';
import { copyInvitation, shareQuestion } from './share.js';
import { askZhihu, generateWorldline, generationAvailable, loadPrivateSamples } from './api.js';
import { plazaResults, plazaView } from './views/plazaView.js';
import { answersView } from './views/discoveryCards.js';
import { journeyEntryView, journeyMapView, journeyTone, journeyView, setupView } from './views/journeyView.js';
import { orbitView } from './views/orbitView.js';
import { categories, formats, genders, makeCatalog, threadModes } from './discovery.js';
import { chooseFlightOption, flightSteps, loadFlight, optionsForStep, saveFlight } from './flight.js';
import { resolveActiveRouteIds } from './comparison.js';
import { choiceView } from './views/choiceView.js';
import { worldlineView } from './views/worldlineView.js';
import { comparisonView } from './views/comparisonView.js';
import { customView, fillExample } from './views/customView.js';
import { esc } from './views/common.js';
import { auditView } from './views/auditView.js';
import { notFoundView } from './views/notFoundView.js';
import { renderFlightMaps } from './flightLines.js';
import { networkContext } from './network.js';
import { networkView } from './views/networkView.js';
import { registerPath, resetTrail } from './journeyPath.js';
import { pickRandomGalaxy, randomView } from './views/randomView.js';
import { plazaSorts } from './plazaRank.js';
import { hotGroups } from './zhihuEditions.js';
import { followStep, keepStepMarker, rememberStep } from './stepNavigation.js';

const main = document.querySelector('main');
main.dataset.deferReaderFetch='true';
const journeyMap = document.querySelector('#journey-map');
const notice = document.querySelector('#notice');
const manual = document.querySelector('#manual');
const copyField = manual.querySelector('textarea');
const copyHelp = document.querySelector('#copy-help');
let questions, catalog, audit, page, question, collection, branch, personId, answerGender, state, noticeTimer, renderedLocation;
const flight = loadFlight();
const motion = createKanshanMotion();
const readingScroll = new Map();
let renderedHash = '', arriving = false;
history.scrollRestoration = 'manual';
const rememberScroll = () => {
  if (!renderedHash) return;
  readingScroll.set(renderedHash,window.scrollY);
  if (readingScroll.size>100)readingScroll.delete(readingScroll.keys().next().value);
};
function readyDestination(link) {
  const route = parseHash(link.hash);
  const item = catalog.find(row => row.id === route.id);
  if (!item || !['answers','question'].includes(route.page) || !route.person) return null;
  return carryFor(catalog,item,route.via,route.from,route.person) ? {route,item} : null;
}
function enterEvidence(link, anchor=link) {
  const ready = readyDestination(link);
  if (!ready) { showNotice('这条连接暂时缺少可核实的原文，留在当前页。'); return; }
  const forgettable = !flight.stops.some(stop=>stop.id===ready.item.id);
  if (!forgettable) {
    explicitTrailChoice = true;
    location.hash = link.hash;
    return;
  }
  motion.run({ready:true,href:link.hash,title:ready.item.title,selections:flight.selections,anchor,
    commit:href=>{ arriving = true; explicitTrailChoice = true; location.hash = href; }});
}
let orbitReading = {};
let orbitPaused = false;
let mapComparePeople;
let comparisonPeople;
let comparisonReturn;
let plazaReturn = '#/plaza';
let availabilityCheck;
let mapLocation, mapSignature, explicitTrailChoice = false, pendingAccordion;
let hotData={}, fixedHot=[], randomPending=false, navigationSection='journey';
const ask={phase:'idle',input:'',about:'',request:null};
let pendingLiveSearch=null, askCooldownTimer=0, askCooldownUntil=0;
const readerContinue = createReaderContinue({
  getCatalog:()=>catalog, getFlight:()=>flight, hash:()=>location.hash,
  search:askZhihu, importSample,
  onRateLimit:noteAskCooldown, cooldown:()=>askCooldownUntil>Date.now(),
  enter:(href,element)=>enterEvidence({hash:href},element),
});
function noteAskCooldown(error,problem){
  if(error.status===429 && (error.retryAfter || error.code==='request_busy' || !error.code)){
    askCooldownUntil=Date.now()+1000*(error.retryAfter??4);
    ask.backoffMessage=problem;
  }
}
function importSample(raw){
  const saved=saveSample(raw);
  if(!saved)throw Error('取得了知乎材料，但新样本未通过校验。');
  const [item]=makeCatalog([],[sampleAsCollection(saved)]);
  catalog=[...catalog.filter(row=>row.id!==item.id),item];
  return item;
}
const savedSamples=()=>catalog?.filter(item=>item.isPrivateImport)??[];
const emptyFilters = { query: '', category: '', threads: '', format: '', gender: '', sort: '' };
let filters = { ...emptyFilters };
const locationKey = () => location.hash + '\n' + JSON.stringify(history.state?.houlaineReading ?? null);
const custom = { input: '', available: null, error: '', result: null, question: null, request: null, comparing: false, people: null, replayTimers: [], replaying: false };

function moveCompanion(portrait,from,jump=false) {
  if(!from?.width||!portrait)return;
  motion.move(portrait,jump?'hop':'land',{from});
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
  const current=parseHash(location.hash);
  const transition=current.via&&current.from&&selectedPerson&&carryFor(catalog,item,current.via,current.from,selectedPerson.id)
    ? {via:current.via,from:current.from}:undefined;

  const steps = [top];
  if (route) {
    const group = {id:item.id,href:branchLink(item, route.id, answerGender),title:route.name,kind:'galaxy',symbol:'route'};
    if (group.href !== top.href) steps.push(group);
    if (selectedPerson) steps.push({id:item.id,
      href:item.format === 'answers' ? branchLink(item,route.id,answerGender,selectedPerson.id) : readingLink(item,route,selectedPerson),
      title:selectedPerson.author,kind:'planet',symbol:'answer',...(transition?{transition}:{})});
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
  document.querySelector('#dot-legacy').dataset.page=page;
  const nav=rememberStep();
  const visual={selections:flight.selections,trail:flight.stops,trailCursor:flight.trailCursor};
  let title = '浏览故事';
  let networkStop;
  const forkTrail = explicitTrailChoice;
  explicitTrailChoice = false;
  const topic = page === 'question' && question
    ? { ...question, href: branch ? questionLink(question.id) + '/' + encodeURIComponent(branch) : questionLink(question.id), kind: 'galaxy' }
    : ['question', 'compare'].includes(page) ? question : ['orbit', 'answers'].includes(page) ? collection : null;
  if (page === 'home') {
    main.innerHTML = journeyEntryView(flight,catalog);
    title = '首页';
  }
  if (page === 'recommendations') {
    main.innerHTML = journeyView(flight,catalog);
    title = '为你推荐的问题';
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
    main.innerHTML=askView({...ask,retrySeconds:Math.max(0,Math.ceil((askCooldownUntil-Date.now())/1000))},{nav,samples:savedSamples(),catalog,carry:liveRequestContext(catalog,flight,ask.topic,ask.from),selections:flight.selections,returnHref:flight.trailCursor});
  }
  if(page==='report'){
    title='我的探索报告';
    main.innerHTML=explorationReport(reportRows(flight,catalog),readPathSnapshot(),nav);
  }
  if (page === 'random') {
    title='随机旅途';
    main.innerHTML=randomView(flight.selections);
  }
  if (page === 'answers') {
    main.innerHTML = answersView(collection, branch, personId, answerGender, { ...visual,after:parseHash(location.hash).after, nav, catalog, dynamic:true, via:parseHash(location.hash).via, from:parseHash(location.hash).from, visited:flight.stops.slice(0,Math.max(0,flight.stops.findIndex(stop=>stop.href===flight.trailCursor))).map(stop=>stop.id) });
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
    main.innerHTML = networkView(context);
    title = person?.title ?? galaxy.title;
  }
  if (page === 'question') {
    const readerRoute = parseHash(location.hash);
    main.innerHTML = state.routeId
      ? worldlineView(question, state, { ...visual,person:readerRoute.person, after:readerRoute.after && readerRoute.person, questions, nav, dynamic:true,catalog,via:readerRoute.via,from:readerRoute.from,visited:flight.stops.slice(0,Math.max(0,flight.stops.findIndex(s=>s.href===flight.trailCursor))).map(s=>s.id) })
      : choiceView(question, { featured: true, nav, selections:flight.selections });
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
        : state.routeId ? worldlineView(question, state, { custom:true, after:custom.readerAfter, questions })
          : choiceView(question);
      main.innerHTML = (state.routeId ? '' : `<div class="custom-result-bar"><p>${esc(mode + partial)}</p>
        <button class="text-button" data-action="new-question">再问一个问题</button></div>`) + view;
    } else {
      const flagship = questions.find(q => q.id === 'grad-four-paths') ?? questions[0];
      main.innerHTML = customView(flagship, custom, flight.selections);
    }
  }
  document.title = page === 'home' ? productName + ' · ' + homeLead + homeFocus : title + ' · ' + productName;
  if (['home','setup','recommendations','ask','report'].includes(page)) navigationSection='journey';
  if (page==='plaza') navigationSection='plaza';
  if (page==='random') navigationSection='random';
  if (['home','setup','recommendations','plaza','random','ask','report'].includes(page)) {
    try { sessionStorage.setItem('zhitu-primary-section',navigationSection); } catch {}
  }
  const active = page==='audit' ? 'nav-audit' : 'nav-'+navigationSection;
  for (const item of document.querySelectorAll('.masthead nav a, #nav-audit')) {
    if (item.id === active && page !== 'missing') item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  for (const link of main.querySelectorAll('[data-return-plaza]')) link.setAttribute('href', plazaReturn);
  bindGalaxyScenes(main);
  if(page==='report'&&moveFocus)motion.move(main.querySelector('.report-index'),'reveal');
  if(page==='home'&&moveFocus)motion.move(main.querySelector('.journey-entry-portrait .kanshan-character'),'idle');
  const mainHeading=main.querySelector('h1');
  if(mainHeading&&!mainHeading.hasAttribute('tabindex'))mainHeading.tabIndex=-1;
  renderFlightMaps(main);
  drawJourneyMap(stop, fromPortrait);

  if (moveFocus) { (mainHeading??main).focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); }
  delete orbitReading.previous;
  delete orbitReading.travel;
  loadOpenedAnswers(main);
  renderedLocation = locationKey();
  renderedHash=location.hash;
  readerContinue.bind(main.querySelector('[data-reader-end]'));
}

function setReadingHistory(next, push = false, keepStop = false) {
  const { route, narrator, scene } = reading(question, next);
  const url = page === 'question' && scene ? readingLink(question, route, narrator, scene) : '';
  const saved = { houlaineReading: next };
  if (keepStop && page === 'question') saved.journeyStopHref = history.state?.journeyStopHref ?? location.hash;
  history[push ? 'pushState' : 'replaceState'](push ? saved : keepStepMarker(saved), '', url);
}

function navigate(moveFocus, saved) {
  const previousHash=renderedHash;
  const destinationWasVisited=readingScroll.has(location.hash);
  const afterMotion=arriving; arriving=false;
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
  if (route.page === 'setup' && route.edit) {
    flight.step=0;
    flight.done=false;
    flight.selections={};
    saveFlight(flight);
    history.replaceState(history.state,'','#/setup');
  } else if (route.page === 'setup' && flight.done) {
    location.replace('#/journey');
    return;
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
    if(ask.about!==about || ask.topic!==route.topic || ask.fromBranch!==route.fromBranch || ask.from!==route.from || ask.prompt!==route.prompt || previousPage!=='ask'){
      ask.request?.abort();ask.request=null;
      const carry=liveRequestContext(catalog,flight,route.topic,route.from);
      const suggested=carry?.state.nextQuestion===route.prompt?route.prompt:'';
      Object.assign(ask,{phase:'idle',about,topic:route.topic,fromBranch:route.fromBranch,from:route.from,prompt:route.prompt,
        live:route.live||!about,input:suggested,error:null});
    }
  }else{
    if(ask.request){ask.request.abort();ask.request=null;ask.phase='idle';ask.analyzing=false;}
  }
  if (route.page !== 'custom') {
    if (custom.request) { custom.request.abort(); custom.request = null; }
    clearCustomReplay();
  }
  if (route.page === 'plaza') {
    const params = route.filters;
    const get = (key, options) => Object.hasOwn(options, params.get(key)) ? params.get(key) : '';
    filters = { query: (params.get('query') ?? '').slice(0, 120), category: get('category', categories),
      threads: get('threads', threadModes), format: get('format', formats), gender: get('gender', genders), sort:get('sort',plazaSorts) };
    plazaReturn = plazaLink(filters);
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
  if(page==='ask')refreshAskCooldown();
  if(page==='ask' && pendingLiveSearch){
    const pending=pendingLiveSearch;pendingLiveSearch=null;
    if(pending.href===location.hash){
      const carry=liveRequestContext(catalog,flight,ask.topic,ask.from);
      if(pending.start || (carry && carry.state.nextQuestion===ask.prompt)){
        if(pending.start){resetTrail(flight);saveFlight(flight);}
        void runAsk(pending.question,!pending.start);
      }
    }
  }
  if (destinationWasVisited && !accordion && !afterMotion && ['question','answers'].includes(page)) window.scrollTo({top:readingScroll.get(location.hash),behavior:'instant'});
  if (afterMotion) (main.querySelector('h1')??main).focus({preventScroll:true});
  const visualTraveler=main.querySelector('[data-motion-character]')??journeyMap.querySelector('.map-kanshan .voyager');
  if(afterMotion&&visualTraveler)motion.move(visualTraveler,'land');
  if (!afterMotion && moveFocus && visualTraveler) {
    const before=parseHash(previousHash), next=parseHash(location.hash);
    const lightweight=destinationWasVisited?'return':before.id&&before.id===next.id?'hop':route.person?'land':'';
    if(lightweight)motion.move(visualTraveler,lightweight);
  }
  if (accordion) {
    window.scrollTo({top:accordion.y,behavior:'instant'});
    const card = [...main.querySelectorAll('.compact-answer')].find(item=>item.dataset.authorId===accordion.id);
    card?.querySelector('summary')?.focus({preventScroll:true});
  }
  if (page === 'setup' && entryPortrait?.width && !motion.reduced()) {
    moveCompanion(main.querySelector('.companion-portrait .voyager'), entryPortrait);
    main.querySelector('.setup-form').animate?.([{ opacity: 0 }, { opacity: 1 }],
      { duration: 260, delay: 190, fill: 'backwards', easing: 'ease-out' });
  }
  if (page === 'plaza' && Number.isFinite(history.state?.plazaScroll)) {
    window.scrollTo({ top: history.state.plazaScroll, behavior: 'instant' });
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
  const stepButton=event.target.closest('button[data-step-direction]');
  if(stepButton && !stepButton.disabled){
    followStep(stepButton.dataset.stepDirection,stepButton.dataset.stepFallback);
    return;
  }
  const plain = !event.defaultPrevented && event.button===0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  const evidence=event.target.closest('a[data-evidence-next],a[data-live-ready]');
  if(plain&&evidence){
    event.preventDefault();
    rememberScroll();
    enterEvidence(evidence);
    return;
  }
  if(plain&&event.target.closest('a[href^="#/"]'))rememberScroll();
  const profileQuestion=event.target.closest('a[data-start-query]');
  if(plain&&profileQuestion){
    pendingLiveSearch={href:profileQuestion.hash,question:profileQuestion.dataset.startQuery,start:true};
  }
  const liveLink=event.target.closest('a[data-live-transition]');
  if(plain && liveLink){
    const next=parseHash(liveLink.hash);
    const carry=liveRequestContext(catalog,flight,next.topic,next.from);
    if(carry && carry.state.nextQuestion===next.prompt)pendingLiveSearch={href:liveLink.hash,question:next.prompt};
  }
  const newDestination = event.target.closest('a.compact-galaxy, a[data-scene-enter], a[data-journey-stop], .plaza-hot-list a, .topic-card-link');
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
    history.replaceState(keepStepMarker({ plazaScroll: window.scrollY }), '');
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
    },motion.reduced()?0:380);
    return;
  }
  if (action === 'journey-clear-stops') {
    resetTrail(flight);
    saveFlight(flight);
    draw();
    return;
  }
  if (action === 'journey-edit') {location.hash='#/setup?edit=1';return;}
  if (action === 'journey-select' && page==='setup') {
    const stage=flightSteps[flight.step];
    if(stage&&chooseFlightOption(flight.selections,stage,button.dataset.value)){
      flight.step+=1;
      drawJourneyStep();
    }
    return;
  }
  if (action === 'reader-continue') {readerContinue.start(true);return;}
  if (action === 'reader-stay') {readerContinue.stop(true);motion.cancel({restoreFocus:true});return;}
  if(action==='ask-cancel'){
    ask.request?.abort(); ask.request=null;
    Object.assign(ask,{phase:'cancelled',analyzing:false});
    showAskResult(); return;
  }
  if(action==='ask-example'){
    ask.input=button.dataset.value;
    const field=main.querySelector('#ask-question');field.value=ask.input;field.focus();
    return;
  }
  if(action==='ask-expand-search'){await runAsk(ask.input,true);return;}
  if(action==='report-node'){
    const target=document.getElementById(button.dataset.value);
    if(!target)return;
    for(const node of main.querySelectorAll('[data-action="report-node"]'))node.removeAttribute('aria-current');
    button.setAttribute('aria-current','true');
    target.scrollIntoView({block:'center',behavior:'instant'});
    target.focus({preventScroll:true});
    return;
  }
  if(action==='report-where'){
    const nodes=[...main.querySelectorAll('[data-action="report-node"]')];
    const node=nodes.find(a=>a.dataset.value===button.dataset.value);
    if(!node)return;
    const map=node.closest('details');
    if(map)map.open=true;
    nodes.forEach(other=>other.removeAttribute('aria-current'));
    node.setAttribute('aria-current','true');
    node.scrollIntoView({block:'nearest',behavior:'instant'});
    node.focus({preventScroll:true});
    return;
  }
  if(action==='report-save'){
    if(savePathSnapshot(reportRows(flight,catalog)))showNotice('当前路径已保存为对照');
    draw(false); return;
  }
  if(action==='report-clear'){clearPathSnapshot();draw(false);return;}
  if(action==='report-copy'){
    const rows=reportRows(flight,catalog);
    const body=['知途 · 我的探索报告',...rows.map((r,i)=>(i+1)+'. '+r.title+' / '+r.author+'\n'+[r.outcome,r.transition?.reason,r.transition?'两端引文：'+r.transition.fromQuote+' → '+r.transition.toQuote:'',r.transition?.source,r.check?'还想验证：'+r.check:'',r.source].filter(Boolean).join('\n'))].join('\n\n');
    try{await navigator.clipboard.writeText(body);showNotice('探索报告已复制');}catch{showNotice('当前浏览器无法复制，可在页面长按选取。');}
    return;
  }
  if(action==='ask-copy'){
    try{await navigator.clipboard.writeText(ask.input);showNotice('已复制问题');}
    catch{const field=main.querySelector('#ask-question');field?.focus();field?.select();showNotice('已选中问题文字，可以手动复制');}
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
  if (action === 'plaza-sector') {
    const form = main.querySelector('#plaza-filters');
    form.elements.category.value = button.dataset.value;
    updateFilters(form);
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
    history.replaceState(keepStepMarker(), '');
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
    if (page === 'compare') history.replaceState(keepStepMarker(), '', comparisonLink(question, people));
    draw(false);
    return;
  }
  if (action === 'compare-all-lanes') {
    const people = page === 'custom' ? custom.people : comparisonPeople;
    people.delete('_lanes');
    if (page === 'compare') history.replaceState(keepStepMarker(), '', comparisonLink(question, people));
    draw(false);
    return;
  }
  if (action === 'compare-swap-gap') {
    const people = page === 'custom' ? custom.people : comparisonPeople;
    people.set(button.dataset.route, button.dataset.person);
    if (page === 'compare') history.replaceState(keepStepMarker(), '', comparisonLink(question, people));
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
      history.replaceState(keepStepMarker(), '', questionLink(question.id));
      navigate(true);
      return;
    }
    state = atChoice(question.id);
    custom.comparing = false;
    history.replaceState(keepStepMarker(), '');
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
  history.replaceState(keepStepMarker(), '', comparisonLink(question, comparisonPeople));
  loadOpenedAnswers(main);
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
  const previousCategory = filters.category;
  for (const key of Object.keys(filters)) filters[key] = form.elements[key].value;
  savePlazaLocation();
  main.querySelector('#plaza-results').innerHTML = plazaResults(catalog.filter(item=>!item.isHot), filters, flight.selections);
  if (previousCategory !== filters.category) {
    for (const sector of main.querySelectorAll('[data-action="plaza-sector"]')) {
      const active = sector.dataset.value === filters.category;
      sector.setAttribute('aria-pressed', String(active));
      sector.querySelector('[data-course]')?.toggleAttribute('data-course-active', active);
    }
    renderFlightMaps(main);
  }
}

function savePlazaLocation() {
  plazaReturn = plazaLink(filters);
  history.replaceState(keepStepMarker(), '', plazaReturn);
  loadOpenedAnswers(main);
  renderedLocation = locationKey();
}

function showAskResult(focus=true){
  if(page!=='ask')return;
  draw(false);
  if(focus)main.querySelector(ask.phase==='local'||ask.phase==='created'?'.ask-context-choice a':'#ask-result')?.focus({preventScroll:true});
}
function refreshAskCooldown(){
  clearTimeout(askCooldownTimer);
  if(page!=='ask')return;
  const remaining=Math.max(0,Math.ceil((askCooldownUntil-Date.now())/1000));
  const button=main.querySelector('#ask-submit');
  if(button&&ask.phase!=='loading'&&!ask.analyzing){
    button.disabled=remaining>0;
    button.textContent=remaining>0?`等 ${remaining} 秒再查`:'查找回答';
  }
  if(remaining>0)askCooldownTimer=setTimeout(refreshAskCooldown,1000);
}
async function runAsk(input,remoteOnly=false) {
  if(ask.request)return;
  ask.input=questionText(input);
  if(askCooldownUntil>Date.now()){
    Object.assign(ask,{phase:'error',error:ask.backoffMessage??'稍等一下再查知乎。'});showAskResult();refreshAskCooldown();return;
  }
  if(ask.input.length<4){
    Object.assign(ask,{phase:'error',error:'再写具体一点，例如「买二手手机怎么验机？」'});
    showAskResult();return;
  }
  const carry=liveRequestContext(catalog,flight,ask.topic,ask.from);
  const searchQuestion=contextualQuestion(ask.input,carry?carry.state.end:ask.about);
  const context=questionText(ask.about);
  const scope=context && ask.input!==context?catalog.filter(item=>questionText(item.title)!==context):catalog;
  const usable=new Set(indexExperiences(catalog).filter(n=>n.start||n.end).map(n=>n.topicId));
  const matches=carry||remoteOnly?[]:localMatches(searchQuestion,scope.filter(q=>usable.has(q.id)));
  if(matches.length){Object.assign(ask,{phase:'local',items:matches});showAskResult();return;}
  const request=new AbortController();
  const timer=setTimeout(()=>request.abort(),82000);
  ask.request=request;ask.phase='loading';ask.sources=[];showAskResult();
  try{
    const queryContext=carry?{excludeUrls:carry.excludeUrls,endState:carry.state.end}:{};
    let result=await askZhihu(searchQuestion,request.signal,{...queryContext,mode:'sources'});
    if(ask.request!==request)return;
    if(result.status==='sources'&&result.reason==='analysis-deferred'){
      Object.assign(ask,{phase:'sources',sources:result.sources,reason:result.reason,analyzing:true});
      showAskResult(false);
      result=await askZhihu(searchQuestion,request.signal,queryContext);
      if(ask.request!==request)return;
      ask.analyzing=false;
    }
    if(result.status==='created'){
      const saved=saveSample(result.sample);
      if(!saved)throw Error('取得了知乎材料，但新样本未通过校验。');
      const same=catalog.find(item=>item.sourceUrl===saved.sourceUrl&&item.id!==saved.id);
      if(same&&!ask.live){Object.assign(ask,{phase:'local',items:[same]});showAskResult();return;}
      const [collection]=makeCatalog([],[sampleAsCollection(saved)]);
      catalog=[...catalog.filter(item=>item.id!==collection.id),collection];
      const match=carry&&carryFor(catalog,collection,carry.origin.item.id,carry.origin.person.id);
      const matchedHref=match?attachCarry(branchLink(collection,match.edge.target.branchId,null,match.edge.target.personId),carry.origin.item.id,carry.origin.person.id):null;
      Object.assign(ask,{phase:'created',sample:collection,persisted:result.persisted===true,resultHref:matchedHref,unverifiedTransition:Boolean(carry&&!match)});
    } else if(result.status==='sources'){
      Object.assign(ask,{phase:'sources',sources:result.sources,reason:result.reason});
    } else if(result.status==='not_found'){
      Object.assign(ask,{phase:'not_found'});
    } else throw Error('知乎没有返回可以确认的结果，暂不跳转。');
    showAskResult();
  }catch(error){
    if(ask.request!==request)return;
    const problem=error.name==='AbortError'?'这次等知乎回复超时了。可以重试，问题会保留。':String(error.message).slice(0,180);
    Object.assign(ask,{phase:'error',error:problem,analyzing:false});
    noteAskCooldown(error,problem);
    showAskResult();refreshAskCooldown();
  }finally{clearTimeout(timer);if(ask.request===request)ask.request=null;}
}
async function onSubmit(event) {
  if(event.target.id==='start-live-exploration'){
    event.preventDefault();
    const question=questionText(event.target.elements.question.value);
    if(question.length<4){showNotice('把问题写具体一点');return;}
    pendingLiveSearch={href:'#/ask',question,start:true};
    location.hash='#/ask';
    return;
  }
  if(event.target.id==='ask-form'){
    event.preventDefault();
    await runAsk(event.target.elements.question.value);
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

function revealShell(){
  document.querySelector('#dot-loading-shell')?.remove();
  document.querySelector('#dot-legacy').hidden=false;
}
async function start() {
  try {
    const [stories, auditSample, answerCollections, snapshot, edition, samples, privateSamples] = await Promise.all([
      load('worldlines'), load('audit-sample'), load('answer-collections'),
      load('hot-snapshot').catch(()=>null), load('zhihu-edition').catch(()=>null), load('knowledge-samples').catch(()=>null), loadPrivateSamples(),
    ]);
    hotData=snapshot ?? {};
    fixedHot=hotGroups(hotData,edition?.hotAnswers);
    questions = stories.worldlines.map(forReading);
    const privateCatalog=[...new Map([...getSamples(),...privateSamples.map(sampleFromPayload).filter(Boolean)].map(sample=>[sample.id,sample])).values()];
    catalog = makeCatalog(questions, [...answerCollections.collections,...(edition?.collections??[]),...(samples?.collections??[]),...fixedHot,...privateCatalog.map(sampleAsCollection)]);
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
    revealShell();
    navigate(false, history.state?.houlaineReading);
    const syncHistory = () => {
      if (locationKey() !== renderedLocation) { rememberScroll(); readerContinue.stop(); motion.cancel(); navigate(true, history.state?.houlaineReading); }
    };
    window.addEventListener('hashchange', syncHistory);
    window.addEventListener('popstate', syncHistory);
    window.addEventListener('keydown', onKeydown);
    main.addEventListener('galaxy-hop',event=>motion.move(event.target.closest('[data-galaxy-scene]')?.querySelector('[data-motion-character]'),'hop'));
    const motionPref=document.querySelector('#motion-preference');
    if(motionPref)motion.bindPreference(motionPref);
    window.addEventListener('scroll',()=>{rememberScroll();readerContinue.scroll();},{passive:true});
    journeyMap.addEventListener('click',rememberScroll);
    window.addEventListener('resize', positionMapCompanion);
    bindAnswerReaders(main);
    main.addEventListener('click', onAction);
    main.addEventListener('click',event=>{if(event.target.closest('.reader-report')){readerContinue.stop();motion.cancel();}},true);
    journeyMap.addEventListener('click', resetAtBase);
    main.addEventListener('submit', onSubmit);
    main.addEventListener('change', event => {
      const select = event.target;
      if (select.dataset.compareRoute) {
        const people = page === 'custom' ? custom.people : comparisonPeople;
        people.set(select.dataset.compareRoute, select.value);
        if (page === 'compare') history.replaceState(keepStepMarker(), '', comparisonLink(question, people));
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
    revealShell();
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