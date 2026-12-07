import { categories } from '../discovery.js';
import { activePlazaFilters, facetValues, matchPlaza, plazaSearchPriority, plazaTagOptions, readingForms } from '../plazaFacets.js';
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
  const items=matchPlaza(catalog,filters);
  const results=rankFeatured(items,{selections,sort:filters.sort});
  if (!filters.sort && filters.query) {
    results.sort((a,b)=>plazaSearchPriority(b.item,filters.query)-plazaSearchPriority(a.item,filters.query));
  }
  return `<p class="result-count" role="status">${results.length} 个问题</p>
    ${results.length?`<div class="topic-grid">${results.map(row=>discoveryCard(row.item,row,cardTags(row.item,filters))).join('')}</div>`:
      '<div class="empty surface"><h3>没有符合当前条件的问题</h3><button type="button" class="secondary" data-action="clear-filters">清空筛选</button></div>'}`;
}


function cardTags(item, filters) {
  const options = plazaTagOptions([item], item.category);
  const selected = facetValues(filters.tag);
  const ids = [...selected.filter(id=>options[id]),...Object.keys(options)];
  return [...new Set(ids.map(id=>options[id]))].slice(0,3);
}

function facetRow(name, label, options, catalog, filters) {
  const selected = facetValues(filters[name]);
  const available = matchPlaza(catalog,{...filters,[name]:''});
  const field = name==='tag' ? 'plazaTags' : 'plazaReading';
  const buttons = Object.entries(options).map(([id,title])=>{
    const count = available.filter(item=>item[field].includes(id)).length;
    return '<button type="button" class="plaza-facet-chip" data-action="plaza-facet" data-field="'+name+'" data-value="'+id+
      '" aria-pressed="'+selected.includes(id)+'">'+esc(title)+' <span aria-hidden="true">'+count+'</span></button>';
  });
  return buttons.length ? '<fieldset class="plaza-facet-row"><legend>'+label+'</legend><div class="plaza-facet-options">'+buttons.join('')+'</div></fieldset>' : '';
}

export function plazaFilterFacets(catalog, filters) {
  const tags = filters.category ? facetRow('tag','具体情境',plazaTagOptions(catalog,filters.category),catalog,filters) : '';
  return tags+facetRow('reading','阅读形式',readingForms,catalog,filters);
}

export function plazaActiveFilters(catalog, filters) {
  const active = activePlazaFilters(filters,catalog);
  if (!active.length) return '';
  return '<div class="plaza-active" aria-label="已选条件"><span>已选</span>'+active.map(({name,id,label})=>
    '<button type="button" class="plaza-active-chip" data-action="remove-plaza-filter" data-field="'+name+'" data-value="'+id+
    '" aria-label="取消'+esc(label)+'">'+esc(label)+' <span aria-hidden="true">×</span></button>'
  ).join('')+'</div>';
}

export function plazaView(catalog, filters, selections={}, hot={}, fixedHot=[]) {
  return `<div class="plaza-page">
    <header class="page-head"><h1>知识广场</h1></header>
    <div id="plaza-hot">${hotTopicsView(hot, fixedHot)}</div>
    <section class="plaza-featured" aria-labelledby="plaza-featured-title">
      <header class="page-head"><h2 id="plaza-featured-title" tabindex="-1">精华问题</h2></header>
      <form id="plaza-filters" class="plaza-filters surface" role="search" aria-label="筛选精华问题">
        <div class="plaza-filter-main">
          <label class="field plaza-query">搜索<input type="search" name="query" maxlength="120" value="${esc(filters.query)}" placeholder="搜问题、关键词或答主"></label>
          ${select('category','主题',categories,filters.category)}
          ${select('sort','排序',plazaSorts,filters.sort,'为你推荐')}
        </div>
        <div id="plaza-facets">${plazaFilterFacets(catalog,filters)}</div>
        <div class="plaza-filter-footer">
          <button type="button" class="text-button filter-clear" data-action="clear-filters">清空筛选</button>
        </div>
      </form>
      <div id="plaza-active-filters">${plazaActiveFilters(catalog,filters)}</div>
      <section id="plaza-results" aria-label="筛选结果">${plazaResults(catalog,filters,selections)}</section>
    </section>
  </div>`;
}