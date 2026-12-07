import './styles/atlas.css';
import {bindAnswerReaders,loadOpenedAnswers} from './answerReader.js';
import './styles/tokens.css';
import { homeFocus, homeLead, productName } from './brand.js';
import './styles/app.css';
import './styles/compact-reader.css';
import './styles/step-controls.css';
import './styles/journey-launch.css';
import './styles/ask.css';
import { questionText } from '../../shared/question-match.mjs';


import './styles/discovery.css';
import './styles/flight.css';
import './styles/knowledge-web.css';
import {mountKnowledgeWeb} from './knowledgeWeb.js';
import './styles/planets.css';
import './styles/journeys.css';
import './styles/courses.css';
import { branchLink, parseHash, plazaLink, questionLink, readingLink } from './router.js';
import { canonicalPublicHash, migratePublicTrail } from './publicRoutes.js';
import { advance, atChoice, reading } from './store.js';
import { copyInvitation, shareQuestion } from './share.js';
import { journeyEntryView, journeyMapView, journeyTone, journeyView, setupView } from './views/journeyView.js';
import { addPlazaFacets, facetValues, plazaTagOptions, readPlazaFilters } from './plazaFacets.js';
import { chooseFlightOption, flightSteps, loadFlight, saveFlight } from './flight.js';
import { notFoundView } from './views/notFoundView.js';
import { networkContext } from './network.js';
import { registerPath, resetTrail } from './journeyPath.js';
import { pickRandomGalaxy, randomView } from './views/randomView.js';
import { bindStepTargets } from './stepNavigation.js';

const main = document.querySelector('main');
const journeyMap = document.querySelector('#journey-map');
const notice = document.querySelector('#notice');
const manual = document.querySelector('#manual');
const copyField = manual.querySelector('textarea');
const copyHelp = document.querySelector('#copy-help');
let questions=[], catalog=[], audit, page, question, collection, branch, personId, answerGender, state, noticeTimer, renderedLocation;
const flight = loadFlight();
let orbitReading = {};
let plazaReturn = '#/plaza';
let plazaSection = '';
let mapLocation, mapSignature, explicitTrailChoice = false, pendingAccordion;
let hotData={}, fixedHot=[], randomPending=false, navigationSection='journey';
const views={};
const pendingViews={};
let pendingCatalog, catalogLoaded=false, routeTicket=0;
const ask={phase:'idle',input:'',about:'',};

const emptyFilters = readPlazaFilters(new URLSearchParams(), []);
let filters = { ...emptyFilters };
const locationKey = () => location.hash + '\n' + JSON.stringify(history.state?.houlaineReading ?? null);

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
  const existing = flight.stops.find(stop=>stop.id===topic.id && stop.kind===(topic.kind ?? 'galaxy'));
  const tone = topic.tone ?? existing?.tone ?? journeyTone(flight.stops);
  return registerPath(flight,[{id:topic.id,href,title:topic.title,kind:topic.kind ?? 'galaxy',tone}],fork);
}

function recordReadingTrail(item, selectedPerson, fork) {
  const tone = flight.stops.find(stop=>stop.id===item.id)?.tone ?? journeyTone(flight.stops);
  const topic = {id:item.id,href:branchLink(item),title:item.title,kind:'galaxy',tone};
  const href = location.hash;
  const nodes = selectedPerson
    ? [topic,{...topic,href,title:selectedPerson.author,kind:'planet'}]
    : [{...topic,href}];
  return registerPath(flight,nodes,fork);
}

function restartJourney() {
  resetTrail(flight);
  saveFlight(flight);
}

function draw(moveFocus = true, fromPortrait) {
  // Preserve the one page-rotating quote when the home card is replaced.
  const wisdom=document.querySelector('#site-wisdom');
  if(main.contains(wisdom))document.querySelector('.site-footer').prepend(wisdom);
  const footer=document.querySelector('.site-footer');
  footer.classList.toggle('site-footer--home',page==='home');
  const visited=flight.stops.slice(0,Math.max(0,flight.stops.findIndex(stop=>stop.href===flight.trailCursor))).map(stop=>stop.id);
  let title = '知识广场';
  const forkTrail = explicitTrailChoice;
  explicitTrailChoice = false;
  const topic = page === 'question' && question
    ? { ...question, href: branch ? questionLink(question.id) + '/' + encodeURIComponent(branch) : questionLink(question.id), kind: 'galaxy' }
    : page === 'answers' ? collection : null;
  if (page === 'home') {
    main.innerHTML = journeyEntryView(catalog,flight.stops.find(stop=>stop.href===flight.trailCursor),__ZHITU_HOME_MAP__);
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
    main.innerHTML = views.plaza.plazaView(catalog.filter(item=>!item.isHot), filters, flight.selections, hotData, fixedHot);
  }
  if (page === 'ask') {
    title='我有想问的具体问题';
    main.innerHTML=views.ask.askView(ask,{catalog});
  }
  if (page === 'random') {
    title='随机旅途';
    main.innerHTML=randomView(flight.selections);
  }
  if (page === 'answers') {
    main.innerHTML = views.answers.answersView(collection, branch, personId, answerGender, { after:parseHash(location.hash).after, catalog, visited });
    title = collection.title;
  }
  if (page === 'audit') { main.innerHTML = views.audit.auditView(audit); title = '内容如何溯源'; }
  if (page === 'missing') { main.innerHTML = notFoundView(); title = '未收录的问题'; }
  if (page === 'question') {
    const readerRoute = parseHash(location.hash);
    main.innerHTML = state.routeId
      ? views.question.worldlineView(question, state, { person:readerRoute.person, after:readerRoute.after && readerRoute.person, questions, catalog, visited })
      : views.question.choiceView(question, { featured: true });
    title = question.title;
  }
  let stop;
  if (page === 'question' && question) {
    const group = state.routeId ? reading(question,state).route : null;
    const person = group?.narrators.find(item=>item.id===parseHash(location.hash).person);
    stop = recordReadingTrail(question,person,forkTrail);
  } else if (page === 'answers' && collection) {
    const group = collection.branches.find(item=>item.id===branch);
    const direct = (group?.answers ?? []).find(item=>item.id===personId);
    const label = main.querySelector('details[open] .compact-author-text strong')?.textContent;
    const person = direct ?? (personId && label ? {id:personId,author:label} : null);
    stop = recordReadingTrail(collection,person,forkTrail);
  } else if (!stop && topic) stop = recordJourneyStop(topic,forkTrail);
  if (stop) saveFlight(flight);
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
  if(page==='audit')views.audit.renderFlightMaps(main);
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
  const previousPerson = personId;
  const canonical = canonicalPublicHash(location.hash,catalog);
  if (canonical !== location.hash) history.replaceState(history.state, '', canonical);
  const route = parseHash(canonical);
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
  if (route.page === 'plaza') {
    filters = readPlazaFilters(route.filters,catalog.filter(item=>!item.isHot));
    plazaSection = route.filters.get('section')==='featured' ? 'featured' : '';
    plazaReturn = plazaLink({...filters,section:plazaSection});
    if (route.filters.has('threads') || route.filters.has('gender')) {
      history.replaceState(history.state, '', plazaReturn);
    }
  }
  question = questions.find(item => item.id === route.id);
  collection = route.page === 'answers' ? catalog.find(item => item.id === route.id && item.format === 'answers') : null;
  branch = route.branch ?? (route.page==='answers' && collection?.readingMode ? collection.branches[0]?.id : undefined);
  personId = route.person;
  answerGender = route.gender;
  page = route.page;
  if(page!=='random') randomPending=false;
  if (page === 'network') page = 'missing'; // valid network routes use the separate reader shell
  if ((page === 'question' && (!question || branch && !question.routes.some(item => item.id === branch))) ||
      (page === 'answers' && (!collection || branch && !collection.branches.some(item => item.id === branch)))) page = 'missing';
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
  if (previousPage === 'recommendations' && (state.routeId || page === 'answers')) {
    orbitReading.travel = 'landing';
  }
  if (manual.open) manual.close();
  notice.textContent = '';
  if (previousPage === 'answers' && page === 'answers' && previousCollection === collection && previousPerson !== personId) {
    orbitReading.travel = 'jump';
    orbitReading.previousPerson = previousPerson;
  }
  const accordion = pendingAccordion;
  pendingAccordion = null;
  draw(moveFocus && !accordion, entryPortrait);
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

async function onAction(event) {
  const stepButton=event.target.closest('button[data-step-target]');
  if(stepButton && !stepButton.disabled){
    location.hash = stepButton.dataset.stepTarget;
    return;
  }
  const plain = !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  const newDestination = event.target.closest('a.compact-galaxy, a[data-journey-stop], .plaza-hot-list a, .topic-card-link');
  if (plain && newDestination) {
    if (page === 'recommendations' && newDestination.hasAttribute('data-journey-stop')) restartJourney();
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
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if(action==='generate-atlas'){
    const [{showAtlas},{atlasUniverse}]=await Promise.all([import('./atlasDialog.js'),import('./atlasJourney.js')]);
    if(button.isConnected)void showAtlas(flight,undefined,atlasUniverse(catalog));
    return;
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
    randomPending=true;
    const panel=main.querySelector('.random-journey');
    panel.classList.add('is-launching');
    const status=panel.querySelector('.random-status');
    status.textContent='刘看山正在前往一个意想不到的知识节点…';
    button.disabled=true;
    try { await ensureCatalog(); } catch {
      if (button.isConnected) {
        randomPending=false; button.disabled=false; panel.classList.remove('is-launching');
        status.textContent='暂时没能打开题库，请再试一次。';
      }
      return;
    }
    if(!button.isConnected || location.hash!=='#/random')return;
    const target=pickRandomGalaxy(catalog.filter(item=>!item.isHot),previous);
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
  if (!question) return;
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

function onKeydown(event) {
  if (!question || manual.open) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (!state?.routeId) return;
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
  main.querySelector('#plaza-facets').innerHTML = views.plaza.plazaFilterFacets(publicCatalog,filters);
  main.querySelector('#plaza-active-filters').innerHTML = views.plaza.plazaActiveFilters(publicCatalog,filters);
  main.querySelector('#plaza-results').innerHTML = views.plaza.plazaResults(publicCatalog,filters,flight.selections);
  loadOpenedAnswers(main,{offline:true});
}

function savePlazaLocation() {
  plazaReturn = plazaLink({...filters,section:plazaSection});
  history.replaceState({}, '', plazaReturn);
  renderedLocation = locationKey();
}

async function onSubmit(event) {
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
}

const viewLoaders={
  plaza:()=>import('./views/plazaView.js'),
  ask:()=>import('./views/askView.js'),
  answers:()=>import('./views/discoveryCards.js'),
  question:()=>Promise.all([import('./views/choiceView.js'),import('./views/worldlineView.js')]).then(([choice,story])=>({...choice,...story})),
  audit:()=>Promise.all([import('./views/auditView.js'),import('./flightLines.js'),import('./demoCatalog.js').then(module=>module.loadPublicData('audit-sample'))])
   .then(([view,maps,sample])=>{audit=sample;return {...view,...maps};}),
};
const catalogPages=new Set(['plaza','ask','recommendations','answers','question','compare','orbit']);
const retiredReading=hash=>/^#\/(?:compare|orbit|q)(?:[/?]|$)/u.test(hash);
function ensureView(page) {
 if(!viewLoaders[page])return Promise.resolve();
 return pendingViews[page] ??= viewLoaders[page]().then(view=>{views[page]=view;}).catch(error=>{
  delete pendingViews[page];throw error;
 });
}
function ensureCatalog(){
 return pendingCatalog??=import('./demoCatalog.js').then(module=>module.fetchDemoCatalog()).then(data=>{
  hotData=data.hot;fixedHot=data.fixedHot;questions=data.questions;catalog=data.catalog.map(addPlazaFacets);
  const migrated = migratePublicTrail(flight.stops, flight.trailCursor, catalog);
  flight.trailCursor = migrated.trailCursor;
  flight.stops = migrated.stops.flatMap(stop => {
    if (!stop || typeof stop.href !== 'string' || !stop.href.startsWith('#/')) return [];
    const route = parseHash(stop.href);
    if (route.page === 'network') return networkContext(route) ? [stop] : [];
    const item = catalog.find(entry => entry.id === stop.id);
    return item && route.id === item.id ? [{ ...stop, title: typeof stop.title === 'string' ? stop.title : item.title }] : [];
  });
  if (!flight.stops.some(stop=>stop.href===flight.trailCursor)) flight.trailCursor=null;
  catalogLoaded=true;
 }).catch(error=>{pendingCatalog=undefined;throw error;});
}

async function showCurrentRoute(moveFocus=false){
 const ticket=++routeTicket;
 const initialHash=location.hash;
 const route=parseHash(initialHash);
 const catalogRequired=catalogPages.has(route.page)||retiredReading(initialHash)||
  (route.page==='home'&&flight.stops.some(stop=>retiredReading(stop.href)));
 const waiting=[];
 if(catalogRequired&&!catalogLoaded)waiting.push(ensureCatalog());
 if(!retiredReading(initialHash)&&viewLoaders[route.page]&&!views[route.page])waiting.push(ensureView(route.page));
 try {
   if(waiting.length){
    main.setAttribute('aria-busy','true');
    if(moveFocus)main.innerHTML='<p class="loading-status" role="status">正在打开知途…</p>';
    await Promise.all(waiting);
   }
   if(ticket!==routeTicket||initialHash!==location.hash)return;
   if(retiredReading(initialHash)){
    const target=parseHash(canonicalPublicHash(initialHash,catalog)).page;
    if(viewLoaders[target]&&!views[target])await ensureView(target);
    if(ticket!==routeTicket||initialHash!==location.hash)return;
   }
   main.removeAttribute('aria-busy');
   navigate(moveFocus,history.state?.houlaineReading);
 }catch{
   if(ticket!==routeTicket||initialHash!==location.hash)return;
   main.removeAttribute('aria-busy');
   main.innerHTML='<section class="empty surface problem-page"><h1>知途暂时加载失败</h1><p>请检查网络连接，再重新加载。</p><button class="primary">重新加载</button></section>';
   main.querySelector('button').onclick=()=>location.reload();
 }
}

function start() {
    try { navigationSection=sessionStorage.getItem('zhitu-primary-section') || 'journey'; } catch {}
    const syncHistory = () => {
      if (locationKey() !== renderedLocation) void showCurrentRoute(true);
    };
    window.addEventListener('hashchange', syncHistory);
    window.addEventListener('popstate', syncHistory);
    window.addEventListener('keydown', onKeydown);
    window.addEventListener('resize', positionMapCompanion);
    bindAnswerReaders(main,{offline:true});
    main.addEventListener('click', onAction);
    main.addEventListener('submit', onSubmit);
    main.addEventListener('change', event => {
      const select = event.target;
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
    });
    void showCurrentRoute();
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

start();