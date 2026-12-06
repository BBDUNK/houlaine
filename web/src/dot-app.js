import {atlasUniverse} from './atlasJourney.js';
import {hotGroups} from './zhihuEditions.js';
import {showAtlas} from './atlasDialog.js';
import './styles/atlas.css';
import {bindAnswerReaders,loadOpenedAnswers} from './answerReader.js';
import './styles/compact-reader.css';
import { current, fromHash, getGalaxy, normalize, starting, toHash, transition } from './dot-route.js';
import { asExploreCollections } from '../../shared/explore-sources.mjs';
import { makeCatalog } from './discovery.js';
import { forReading } from './store.js';
import { recommendedQuestions } from './relatedQuestions.js';
import { renderDot } from './dot-view.js';
import { loadFlight, saveFlight } from './flight.js';
import { registerPath, resetTrail } from './journeyPath.js';
import { bindStepTargets } from './stepNavigation.js';
import { journeyMapView } from './views/journeyView.js';
import votes from './dot-votes.js';
import './styles/tokens.css';
import './styles/flight.css';
import './styles/planets.css';
import './dot.css';
import './styles/step-controls.css';

const root = document.querySelector('#dot-app');
bindAnswerReaders(root,{offline:true});
const flight = loadFlight();
try { localStorage.removeItem('houlaine.dot.reader.v1'); } catch {}
const deep = fromHash(location.hash);
const snapshot = history.state?.dot;
const resume = snapshot && toHash(snapshot) === location.hash;
let state = resume ? normalize(snapshot) : deep ?? starting();
let scrollTimer, positionRail, activeSection='journey';
let demoCatalog=null, universe=null;
const load = name => fetch(import.meta.env.BASE_URL + 'data/' + name + '.json').then(response=>{
 if(!response.ok)throw Error(name);
 return response.json();
});
const catalogReady=Promise.all(['worldlines','answer-collections','zhihu-edition','knowledge-samples','explore-archive','archive-reading-guides','relationship-exploration','hot-snapshot'].map(name=>load(name).catch(()=>({}))))
 .then(([world,answers,edition,samples,archive,archiveGuides,relationships,hot])=>{
  demoCatalog=makeCatalog((world.worldlines??[]).map(forReading),[...(answers.collections??[]),...(edition.collections??[]),...(samples.collections??[]),...asExploreCollections(archive.groups,{guides:archiveGuides}),...(relationships.collections??[])]);
  universe=atlasUniverse([...demoCatalog,...hotGroups(hot,edition.hotAnswers)]);
  if(current(state).stop.showNext)paint();
 }).catch(()=>{
  demoCatalog=[];
  if(current(state).stop.showNext)paint();
 });

try { activeSection=sessionStorage.getItem('zhitu-primary-section') || 'journey'; } catch {}
window.addEventListener('resize',()=>positionRail?.());
function networkTrail(fork = false) {
  if (!state.active) return null;
  const nodes = state.stops.flatMap(stop => {
    const ctx = getGalaxy(stop.galaxy,stop.person);
    const base = {id:'network:'+ctx.galaxy.id,href:ctx.root,title:ctx.galaxy.title,kind:'galaxy',tone:ctx.galaxy.tone};
    return ctx.person ? [base,{...base,href:ctx.href,title:ctx.person.author,kind:'planet'}] : [base];
  });
  const stop = registerPath(flight,nodes,fork);
  saveFlight(flight);
  return stop;
}
function paint(fork = false) {
  const prior = root.querySelector('.map-kanshan .voyager')?.getBoundingClientRect();
  const scroll = root.querySelector('.journey-map-rail')?.scrollLeft ?? 0;
  const stop = networkTrail(fork);
  const currentRoute=current(state);
  const {galaxy,person,following}=currentRoute.context;
  const visited=flight.stops.slice(0,Math.max(0,flight.stops.findIndex(row=>row.href===flight.trailCursor))).map(row=>row.id);
  const choices=currentRoute.stop.showNext && demoCatalog ? recommendedQuestions(
   {id:'network:'+galaxy.id,title:galaxy.title},
   person,null,demoCatalog,visited,[],
   {max:following.length?3:4}
  ) : null;
  root.innerHTML = renderDot(state, votes, Boolean(stop), undefined, activeSection, choices);
  bindStepTargets(root, flight.stops, stop?.href, '#/journey');
  loadOpenedAnswers(root,{offline:true});
  if (!stop) { positionRail=undefined; return; }
  const nav = document.createElement('nav');
  nav.className='journey-map';
  nav.setAttribute('aria-label','已走过的航线');
  nav.innerHTML = journeyMapView(flight.stops,flight.selections,stop.href);
  root.querySelector('.dot-header').append(nav);
  const rail = nav.querySelector('.journey-map-rail');
  const node = nav.querySelector('[aria-current="location"]');
  const mascot = nav.querySelector('.map-kanshan');
  const position = () => {
    const box = nav.getBoundingClientRect();
    const active = node.getBoundingClientRect();
    const center = active.left + active.width/2;
    mascot.style.left = (center-box.left)+'px';
    mascot.style.visibility = center >= box.left && center <= box.right ? '' : 'hidden';
  };
  rail.scrollLeft=scroll;
  const bounds=rail.getBoundingClientRect(), active=node.getBoundingClientRect();
  if(active.left<bounds.left || active.right>bounds.right)rail.scrollLeft += active.left-bounds.left-(rail.clientWidth-active.width)/2;
  positionRail=position;
  position();
  rail.addEventListener('scroll',position,{passive:true});
  const voyager=mascot.querySelector('.voyager');
  const to=voyager.getBoundingClientRect();
  if(prior?.width && voyager.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    voyager.animate([{transform:`translate(${prior.left-to.left}px,${prior.top-to.top}px)`},{transform:'none'}],
      {duration:510,easing:'cubic-bezier(.22,.72,.2,1)'});
  }
}
function focus(selector, top = false) {
  if (top) window.scrollTo(0, 0);
  const el = root.querySelector(selector);
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({ block: 'nearest' });
}
function markHistory(replace, y = 0) {
  const next = { ...history.state, dot: state, dotY: y };
  if (replace) history.replaceState(next, '', toHash(state));
  else history.pushState(next, '', toHash(state));
}
history.scrollRestoration = 'manual';
let initialFork = false;
try {
  initialFork = sessionStorage.getItem('zhijing-explicit-network-choice') === location.hash;
  sessionStorage.removeItem('zhijing-explicit-network-choice');
} catch {}
paint(initialFork);
const y = resume ? history.state?.dotY : 0;
markHistory(true, Number.isFinite(y) ? y : 0);
if (Number.isFinite(y)) requestAnimationFrame(() => window.scrollTo(0, y));

root.addEventListener('click', event => {
  const stepButton=event.target.closest('button[data-step-target]');
  if(stepButton && !stepButton.disabled){
    location.hash = stepButton.dataset.stepTarget;
    return;
  }
  const anchor = event.target.closest('.journey-map a');
  if (anchor && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    const target = fromHash(anchor.hash);
    if (target) {
      event.preventDefault();
      const requested = current(target).stop;
      const index = state.stops.findIndex(stop=>stop.galaxy===requested.galaxy);
      const prefix = index >= 0 ? state.stops.slice(0,index) : [];
      markHistory(true,window.scrollY);
      state = { active:true,stops:[...prefix,requested] };
      markHistory(false);
      paint();
      focus('#dot-question',true);
      return;
    }
  }
  const btn = event.target.closest('button[data-action]');
  if (!btn || !root.contains(btn)) return;
  const { action, value } = btn.dataset;
  if(action==='generate-atlas'){
    const saved={...flight,stops:[...flight.stops],selections:{...flight.selections}};
    const from=location.hash;
    void catalogReady.then(()=>{if(location.hash===from)void showAtlas(saved,undefined,universe,()=>{resetTrail(flight);saveFlight(flight);});});
    return;
  }
  const previousPerson = current(state).stop.person;
  const next = transition(state, action, value);
  if (next === state) return;
  markHistory(true, window.scrollY);
  state = next;
  markHistory(!['reveal','advance','back','alternate','previous-galaxy'].includes(action));
  paint(action === 'advance' || action === 'pick' && previousPerson !== value);
  if (['reveal','advance','back','alternate','previous-galaxy'].includes(action)) focus('#dot-question', true);
  else if (action === 'pick') focus('#dot-answer-' + CSS.escape(value));
  else focus('.dot-card-button');
});
function restore() {
  const route = fromHash(location.hash);
  if (!route && location.hash !== '#/dot') return;
  const entry = history.state?.dot;
  state = entry && toHash(entry) === location.hash ? normalize(entry) : route ?? starting();
  paint();
  focus('#dot-question', true);
  if (entry && Number.isFinite(history.state.dotY)) window.scrollTo(0, history.state.dotY);
}
let popHash;
window.addEventListener('popstate', () => {
  popHash = location.hash;
  restore();
  window.setTimeout(() => { popHash = undefined; }, 0);
});
window.addEventListener('hashchange', () => {
  if (popHash !== location.hash) restore();
});
function savePosition() {
  if (location.hash && location.hash !== toHash(state)) return;
  markHistory(true, window.scrollY);
}
window.addEventListener('pagehide',savePosition);
window.addEventListener('scroll', () => {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(savePosition, 140);
}, { passive: true });
