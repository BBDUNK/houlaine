import { categories, formats, genders, threadModes } from '../discovery.js';
import { eligibleBranches, matchesGender } from '../galaxy.js';
import { discoveryCard } from './discoveryCards.js';
import { esc } from './common.js';
import { rankFeatured, plazaSorts } from '../plazaRank.js';

const select = (name, label, options, selected, defaultLabel='全部') => `<label class="field">${label}
  <select name="${name}">
    <option value="">${defaultLabel}</option>
    ${Object.entries(options).map(([value, title]) => `<option value="${value}" ${value===selected?'selected':''}>${title}</option>`).join('')}
  </select></label>`;

const safeHotUrl = input=>{
  try{
    const url=new URL(input);
    return url.origin==='https://www.zhihu.com'&&!url.username&&!url.password&&/^\/question\/\d+\/?$/.test(url.pathname)
      ? url.origin+url.pathname : '';
  }catch{return '';}
};
export function hotTopicsView(data) {
  const seen=new Set();
  const items=(Array.isArray(data?.items)?data.items:[]).flatMap(item=>{
    const url=safeHotUrl(item?.sourceUrl);
    if(!url||seen.has(url)||typeof item?.title!=='string'||!item.title.trim())return [];
    seen.add(url);
    return [{url,title:item.title,rank:item.rank}];
  }).slice(0,8);
  const date=new Date(data?.asOf??Number.NaN);
  const time=Number.isFinite(date.valueOf())?new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Shanghai'}).format(date):'';
  const hint=data?.loading?'正在读取知乎热榜…':data?.live?'知乎实时热榜':'最近一次知乎热榜';
  return `<section class="plaza-hot surface" aria-labelledby="plaza-hot-title">
    <div class="plaza-hot-heading"><h2 id="plaza-hot-title">知乎热点</h2><span class="plaza-hot-time" role="status">${hint}${time?' · '+esc(time):''}</span></div>
    ${items.length?`<ol class="plaza-hot-list">${items.map(({url,title,rank},i)=>`<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">${Number.isSafeInteger(rank)&&rank>0?rank:i+1}</span><strong>${esc(title)}</strong></a></li>`).join('')}</ol>`
      : data?.loading?'':'<p>热榜暂时不可用，仍可浏览下面的精华问题。</p>'}
  </section>`;
}

export function plazaResults(catalog, filters, selections = {}) {
  const terms=String(filters.query??'').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const items=catalog.filter(item=>{
    if(filters.category && item.category!==filters.category)return false;
    if(filters.format && item.format!==filters.format)return false;
    const branches=eligibleBranches(item,filters.gender);
    if(filters.threads==='multi' && branches.length<3)return false;
    if(filters.threads==='dual' && branches.length!==2)return false;
    if(filters.gender && !(item.genders??[]).includes(filters.gender))return false;
    if(!terms.length)return true;
    const text=[item.title,item.premise,categories[item.category],...branches.flatMap(branch=>[
      branch.name,...(branch.answers??branch.narrators??[]).filter(answer=>matchesGender(answer,filters.gender))
        .flatMap(answer=>[answer.title,answer.author,answer.summary,answer.badge]),
    ])].join(' ').toLocaleLowerCase();
    return terms.every(term=>text.includes(term));
  });
  const results=rankFeatured(items,{selections,sort:filters.sort,branchesFor:item=>eligibleBranches(item,filters.gender).map(branch=>({...branch,
    narrators:branch.narrators?.filter(person=>matchesGender(person,filters.gender)),
    answers:branch.answers?.filter(person=>matchesGender(person,filters.gender)),
  }))});
  return `<p class="result-count" role="status">${results.length} 个问题</p>
    ${results.length?`<div class="topic-grid">${results.map(row=>discoveryCard(row.item,filters.gender,row)).join('')}</div>`:
      '<div class="empty surface"><h3>没有匹配的主题</h3><button type="button" class="secondary" data-action="clear-filters">重置筛选</button></div>'}`;
}

export function plazaView(catalog, filters, selections={}, hot={}) {
  return `<div class="plaza-page">
    <header class="page-head"><h1>知识广场</h1></header>
    <div id="plaza-hot">${hotTopicsView(hot)}</div>
    <section class="plaza-featured" aria-labelledby="plaza-featured-title">
      <header class="page-head"><h2 id="plaza-featured-title">精华问题</h2></header>
      <form id="plaza-filters" class="plaza-filters surface" role="search" aria-label="筛选精华问题">
        <label class="field plaza-query">搜索<input type="search" name="query" maxlength="120" value="${esc(filters.query)}" placeholder="搜话题或答主"></label>
        ${select('sort','排序',plazaSorts,filters.sort,'为你推荐')}
        ${select('category','主题',categories,filters.category)}
        ${select('threads','路线数',threadModes,filters.threads)}
        ${select('format','内容形式',formats,filters.format)}
        ${select('gender','答主性别',genders,filters.gender)}
        <button type="button" class="text-button filter-clear" data-action="clear-filters">重置</button>
      </form>
      <section id="plaza-results" aria-label="筛选结果">${plazaResults(catalog,filters,selections)}</section>
    </section>
  </div>`;
}
