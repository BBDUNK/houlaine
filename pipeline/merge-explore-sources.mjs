// Usage: node pipeline/merge-explore-sources.mjs <private-search.json> <review-list.json> [--write]
// Input is a local array of {query, sector, items}, where items are official
// zhihu_search Data.Items. Review rows are {query, category, sourceUrls, guide}.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {normalizeExploreRows,sourceFamily} from '../shared/explore-sources.mjs';

const data=fileURLToPath(new URL('../web/public/data/',import.meta.url));
export function mergeReviewed({existing,searches,review,seenSources=[]}){
 const known=new Set([...seenSources,...existing.map(row=>row.sourceUrl)].map(sourceFamily).filter(Boolean));
 const queryMap=new Map(searches.map(row=>[row.query,normalizeExploreRows(row.items)]));
 const groups=[...existing];
 for(const row of review){
  if(typeof row.guide!=='string'||!row.guide.trim()||typeof row.category!=='string'||!Array.isArray(row.sourceUrls))throw Error('每批候选须人工确认分类、原帖与阅读线索。');
  const possible=queryMap.get(row.query);
  if(!possible)throw Error('审核项无法对到原始检索词。');
  for(const url of row.sourceUrls){
   const source=sourceFamily(url);
   const src=possible.find(x=>x.sourceUrl===source);
   if(!src)throw Error('审核的来源不在官方结果中：'+url);
   if(known.has(source))continue;
   known.add(source);
   groups.push({...src,category:row.category,topics:[row.query],guide:row.guide.trim().slice(0,110)});
  }
 }
 return groups;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [raw,checks,flag]=process.argv.slice(2);
 if(!raw||!checks||flag&&flag!=='--write')throw Error('用法：node pipeline/merge-explore-sources.mjs <官方搜索输入> <审核清单> [--write]');
 const parse=async path=>JSON.parse(await readFile(path,'utf8'));
 const output=data+'explore-archive.json';
 const existing=await parse(output);
 const sourceFiles=['worldlines','answer-collections','knowledge-samples','zhihu-edition','hot-snapshot'];
 const sourceData=await Promise.all(sourceFiles.map(name=>readFile(data+name+'.json','utf8')));
 const seenSources=sourceData.flatMap(s=>s.match(/https:\/\/(?:www|zhuanlan)\.zhihu\.com\/(?:question|p)\/\d+(?:\/answer\/\d+)?/g)??[]);
 const groups=mergeReviewed({existing:existing.groups,searches:await parse(raw),review:await parse(checks),seenSources});
 console.log('已有',existing.groups.length,'· 本次新增',groups.length-existing.groups.length,'· 预计总量',groups.length);
 if(flag==='--write'){
  const updated={...existing,categories:[...new Set(groups.map(g=>g.category))],groups};
  await writeFile(output,JSON.stringify(updated,null,2)+'\n');
 }
}
