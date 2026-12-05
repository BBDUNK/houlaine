import {esc} from './common.js';
import {galaxyRow} from './compactReader.js';
import {makeExploreSeed,nextExplore} from '../explore.js';
import {stepControls} from './stepControls.js';

export function exploreRows(choices){
 return `<ul class="compact-bridge-list" aria-label="新的问题">${choices.map(c=>`<li>
  <ul class="compact-galaxies">${galaxyRow(c)}</ul>
  <p class="compact-next-context"><strong>${esc(c.label)}</strong><span>${esc(c.reason)}</span>
   ${c.provenance==='archive'?'<small>知乎原帖索引</small>':c.provenance==='live'?'<small>知乎实时检索</small>':''}</p>
 </li>`).join('')}</ul>`;
}
export function exploreMenu(item,person,branch,{catalog,trail=[],preferred=[],live=false}={}){
 if(!catalog)return '';
 const seed=makeExploreSeed(item,person,branch,preferred);
 const choices=nextExplore(seed,catalog,trail);
 return `<section class="compact-related explore-related" aria-label="选择下一站">
  ${choices.length?exploreRows(choices):'<p class="compact-no-next">这条路线的站内候选已读完。可以换个方向再开一条路线。</p><a class="primary" href="#/journey">开启新路线</a>'}
  ${live?`<div class="explore-live" data-explore-query="${esc(seed.query)}" data-explore-origin="${esc(item.id)}">
   <button class="text-button" type="button" data-action="explore-live">查找更多知乎问题</button>
   <p data-explore-status role="status" hidden></p><div data-explore-results></div></div>`:''}
 </section>`;
}
export function pilotExploreView({galaxy,person,href,following},options){
 const keys={commute:['跨城通勤','住房'],housing:['住房','租住'],schooling:['上学','住房'],shenzhen:['住房','跨城']};

 return `<section class="compact-topic compact-chooser">
  ${stepControls(options.nav,href)}
  <header class="page-head"><h1>接下来想看什么？</h1></header>
  ${exploreRows(following.filter(g=>!options.trail?.some(s=>s.route?.page==='network'&&s.route.id===g.id)).map(g=>({
     title:g.title,href:'#/network/'+g.id,tone:g.tone,label:'精选接续',reason:'从这位答主最后写到的处境继续。'
  })))}
  ${exploreMenu({id:'network:'+galaxy.id,title:galaxy.title,category:'city',topics:keys[galaxy.id]},person,null,options)}
  <div class="compact-return button-row"><a class="secondary" href="${esc(href)}">返回刚才的回答</a></div></section>`;
}
