import {esc} from './common.js';
import {branchLink} from '../router.js';
import {galaxyPlanets} from '../galaxy.js';
import {companionFigure} from './companionView.js';
import {stepControls} from './stepControls.js';

const layouts=[
 [[72,42]],
 [[24,62],[74,44]],
 [[20,53],[58,27],[81,64]],
 [[17,59],[35,26],[68,29],[82,68]],
 [[16,61],[32,27],[62,27],[84,46],[66,76]],
];
const snippet=value=>{const text=String(value??'').trim().replace(/\s+/g,' ');return text.length>63?text.slice(0,62)+'…':text;};
const number=i=>String(i+1).padStart(2,'0');
const icon=i=>'<span class="scene-planet-symbol scene-planet-symbol--'+i%4+'" aria-hidden="true"></span>';

function audience(branch,gender) {
 const people=galaxyPlanets(branch,gender).map(x=>x.person);
 return {count:people.length,note:snippet(branch.description??branch.premise??people[0]?.summary??people[0]?.scenes?.[0]?.text)};
}
export function galaxyChoice(item, branches, {nav,gender='',featured=true,selections={},returnHref}={}) {
 const choices=branches.map((branch,i)=>({branch,i,...audience(branch,gender)})).filter(a=>a.count);
 if(!choices.length)return '<section class="compact-topic">'+(featured?stepControls(nav,returnHref):'')+'<header class="page-head"><h1>'+esc(item.title)+'</h1></header><p>暂未收录可核实的同题回答。</p></section>';
 const layout=layouts[choices.length-1]??[];
 const [x,y]=layout[0]??[12,70];
 return `<section class="galaxy-topic compact-topic" data-galaxy-scene aria-label="当前问题星系">
  ${featured?stepControls(nav,returnHref):''}
  <header class="page-head galaxy-topic-head"><p class="scene-kicker"><span class="scene-galaxy-symbol" aria-hidden="true"></span> 当前问题</p>
    <h1>${esc(item.title)}</h1>${item.premise?`<p>${esc(item.premise)}</p>`:''}</header>
  <div class="galaxy-choice-layout">
   <details class="galaxy-stage-panel" open>
    <summary class="galaxy-stage-toggle"><span>局部星系</span><span>${choices.length} 条路线</span></summary>
    <div class="galaxy-stage${layout.length?'':' galaxy-stage--many'}" style="--selected-x:${x}%;--selected-y:${y}%">
     <svg class="galaxy-orbits" viewBox="0 0 320 170" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor"><ellipse cx="159" cy="88" rx="134" ry="53" transform="rotate(-12 159 88)"/><ellipse cx="159" cy="88" rx="100" ry="39" transform="rotate(-12 159 88)" stroke-dasharray="3 6"/></g><circle cx="160" cy="88" r="4" fill="currentColor"/><path d="M20 37h10m-5-5v10M271 19h10m-5-5v10M275 135h8m-4-4v8M51 135h8m-4-4v8" stroke="currentColor" stroke-width="1.5"/></svg>
     ${choices.map(({branch,i},index)=>{const [left,top]=layout[index]??[];return `<button type="button" class="scene-planet-button" data-scene-planet="${esc(branch.id)}" ${layout.length?`style="--p-x:${left}%;--p-y:${top}%;" data-x="${left}" data-y="${top}"`:''} aria-pressed="${index===0}" aria-label="${esc(branch.name)}" title="${esc(branch.name)}">${icon(i)}<span aria-hidden="true">${number(i)}</span></button>`;}).join('')}
     ${layout.length?`<div class="scene-companion" data-galaxy-companion aria-hidden="true"><span data-motion-character>${companionFigure(selections,'map')}</span></div>`:''}
    </div>
    <p class="galaxy-stage-caption">当前选中 <strong data-scene-label>${esc(choices[0].branch.name)}</strong></p>
   </details>
   <section class="galaxy-choice-list" aria-label="路线和答主">
    <h2>选一条路线开始</h2>
    <ul class="compact-galaxies">
    ${choices.map(({branch,i,count,note},index)=>`<li data-scene-row="${esc(branch.id)}"${index===0?' data-scene-selected':''}>
     ${featured?`<a class="journey-suggestion surface compact-galaxy" data-scene-enter href="${esc(branchLink(item,branch.id,gender))}">`:`<button type="button" class="journey-suggestion surface compact-galaxy" data-scene-enter data-action="choose" data-route="${esc(branch.id)}">`}
      <span class="scene-route-icon" aria-hidden="true">${icon(i)}<small>${number(i)}</small></span><span class="scene-route-copy"><strong>${esc(branch.name)}</strong><small>${count} 位答主</small>${note?`<span>${esc(note)}</span>`:''}</span><span class="compact-chevron" aria-hidden="true">›</span>
     ${featured?'</a>':'</button>'}
    </li>`).join('')}
    </ul>
   </section>
  </div>
 </section>`;
}

export function bindGalaxyScenes(root) {
 for(const scene of root.querySelectorAll('[data-galaxy-scene]:not([data-scene-bound])')){
  scene.dataset.sceneBound='';
  if(globalThis.matchMedia?.('(max-width: 420px) and (max-height: 640px)').matches)scene.querySelector('.galaxy-stage-panel').open=false;
  const stage=scene.querySelector('.galaxy-stage');
  const label=scene.querySelector('[data-scene-label]');
  const planets=[...scene.querySelectorAll('[data-scene-planet]')];
  const rows=[...scene.querySelectorAll('[data-scene-row]')];
  const set=(id,focus=false)=>{
   const planet=planets.find(node=>node.dataset.scenePlanet===id);
   const row=rows.find(node=>node.dataset.sceneRow===id);
   if(!planet||!row)return;
   const changed=planet.getAttribute('aria-pressed')!=='true';
   for(const other of planets)other.setAttribute('aria-pressed',String(other===planet));
   for(const other of rows)other.toggleAttribute('data-scene-selected',other===row);
   label.textContent=planet.getAttribute('aria-label');
   if(planet.dataset.x&&planet.dataset.y){
    stage.style.setProperty('--selected-x',planet.dataset.x+'%');
    stage.style.setProperty('--selected-y',planet.dataset.y+'%');
   }
   if(changed)scene.dispatchEvent(new CustomEvent('galaxy-hop',{bubbles:true,detail:{branchId:id}}));
   if(focus)row.querySelector('[data-scene-enter]')?.focus();
  };
  for(const planet of planets)planet.addEventListener('click',()=>set(planet.dataset.scenePlanet,true));
  for(const row of rows){
   row.addEventListener('focusin',()=>set(row.dataset.sceneRow));
   row.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')set(row.dataset.sceneRow);});
  }
 }
}

export function readerHeading(item,route,{trail=[],trailCursor,selections={},person}={}) {
 const name=route?.name;
 const different=name&&name!==item.title;
 return `<header class="page-head scene-reader-head">
   <div class="scene-reader-location"><p class="scene-kicker"><span class="scene-galaxy-symbol" aria-hidden="true"></span> 当前问题</p>
    ${different?`<span>${icon(0)} ${esc(name)}</span>`:''}</div>
   <h1>${esc(item.title)}</h1>
   <div class="scene-reader-companion" data-motion-character aria-hidden="true">${companionFigure(selections,'map')}</div>
 </header>`;
}

export function readerTrail(trail=[],cursor,currentItem) {
 const at=trail.findIndex(stop=>stop.href===cursor);
 const open=at<0?[]:trail.slice(0,at+1);
 const visited=open.filter(stop=>stop.kind==='galaxy'&&stop.symbol!=='route'&&/^#\/(?:w|answers|network)\//.test(stop.href)).slice(-5);
 if(!visited.length)return '';
 const last=visited.at(-1)?.id===currentItem?.id?visited.at(-1):null;
 return `<aside class="scene-trail" aria-label="刚刚走过的问题"><h2>我的来路</h2><ol>${visited.map(row=>`<li>${row===last?`<span aria-current="location">${esc(row.title)}</span>`:`<a href="${esc(row.href)}">${esc(row.title)}</a>`}</li>`).join('')}</ol><a class="scene-trail-report" href="#/report">查看探索报告 <span aria-hidden="true">→</span></a></aside>`;
}
