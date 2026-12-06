import { categories, formats, genders, threadModes } from '../discovery.js';
import { eligibleBranches, matchesGender } from '../galaxy.js';
import { discoveryCard } from './discoveryCards.js';
import { esc } from './common.js';
import { rankFeatured, plazaSorts } from '../plazaRank.js';
import { editionLink, hotGroups } from '../zhihuEditions.js';

const select = (name, label, options, selected, defaultLabel='全部') => `<label class="field">${label}
  <select name="${name}">
    <option value="">${defaultLabel}</option>
    ${Object.entries(options).map(([value, title]) => `<option value="${value}" ${value===selected?'selected':''}>${title}</option>`).join('')}
  </select></label>`;

export function hotTopicsView(data, groups = hotGroups(data)) {
  const date=new Date(data?.asOf??Number.NaN);
  const time=Number.isFinite(date.valueOf())?new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Shanghai'}).format(date):'';
  const top = [...groups].sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)).slice(0,10);
  const rows = top.map((item,i)=>{
    const count=item.branches[0].answers.length;
    return `<li${i>=5?' data-extra-hot hidden':''}><a href="${editionLink(item)}"><span class="hot-rank" aria-hidden="true">${Number.isSafeInteger(item.rank)&&item.rank>0?item.rank:i+1}</span><strong>${esc(item.title)}</strong><small>${count?count+' 篇回答':'待收录'}</small></a></li>`;
  }).join('');
  return `<section class="plaza-hot surface" aria-labelledby="plaza-hot-title">
    <div class="plaza-hot-heading"><h2 id="plaza-hot-title">知乎热点</h2><span class="plaza-hot-time">固定热榜${time?' · '+esc(time):''}</span></div>
    ${top.length?`<ol id="plaza-hot-list" class="plaza-hot-list">${rows}</ol>`:'<p>热榜暂时不可用，仍可浏览下面的精华问题。</p>'}
    ${top.length>5?`<button type="button" class="plaza-hot-more text-button" data-action="toggle-hot-topics" data-open-label="展开全部 ${top.length} 个热点" aria-controls="plaza-hot-list" aria-expanded="false">展开全部 ${top.length} 个热点</button>`:''}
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

export function plazaView(catalog, filters, selections={}, hot={}, fixedHot=[]) {
  return `<div class="plaza-page">
    <header class="page-head"><h1>知识广场</h1></header>
    <div id="plaza-hot">${hotTopicsView(hot, fixedHot)}</div>
    <section class="plaza-featured" aria-labelledby="plaza-featured-title">
      <header class="page-head"><h2 id="plaza-featured-title" tabindex="-1">精华问题</h2></header>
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