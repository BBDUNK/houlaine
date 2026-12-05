import { contextMatch } from './flight.js';
import { sourceKey, votesFor } from './views/compactReader.js';

export const plazaSorts = { curated:'内容完整度', votes:'已核实的赞同数' };
const curatedIds = new Set(['grad-four-paths','study-domestic-vs-abroad','city-three-tiers','bigtech-vs-civil-service','post-cubicle-three',
  'thirty-relationship-three','childhood-three-roots','work-vs-postgrad-retry','pivot-vs-stay-deep','city-choice']);

export function qualityStats(item, branches = item.branches, snapshot) {
  const sources=new Set(), evidence=new Set(), votes=new Map();
  let routes=0;
  for (const branch of branches??[]) {
    const before=sources.size;
    for(const person of branch.narrators ?? branch.answers ?? []){
      const url=sourceKey(person.sourceUrl ?? person.url);
      if(url)sources.add(url);
      const vote=votesFor(person,snapshot);
      if(url && vote!==null) votes.set(url,Math.max(vote,votes.get(url)??0));
      for(const s of person.scenes??[]){
        const ref=sourceKey(s.evidenceUrl || person.sourceUrl);
        if(ref && s.evidenceQuote?.trim()) evidence.add(ref+'\n'+s.evidenceQuote.trim());
      }
    }
    if(sources.size>before)routes++;
  }
  const knownVotes=votes.size, totalVotes=[...votes.values()].reduce((a,b)=>a+b,0);
  const quality=Number(curatedIds.has(item.id))*3+Math.min(routes,4)*1.4+Math.min(sources.size,10)*.65+Math.min(evidence.size,18)*.30;
  return {quality,knownVotes,totalVotes};
}

export function rankFeatured(items, {selections={},sort='',branchesFor} = {}) {
  const rows=items.map((item,index)=>{
    const stats=qualityStats(item,branchesFor?.(item)??item.branches);
    const relevance=contextMatch(item,selections).score;
    return {item,...stats,relevance,index,score:relevance+stats.quality+Math.log1p(stats.totalVotes)*.8};
  });
  return rows.sort((a,b)=>{
    const tie=b.relevance-a.relevance || b.quality-a.quality || a.index-b.index;
    if(sort==='votes')return Number(b.knownVotes>0)-Number(a.knownVotes>0) || b.totalVotes-a.totalVotes || tie;
    if(sort==='curated')return b.quality-a.quality || b.totalVotes-a.totalVotes || tie;
    return b.score-a.score || tie;
  });
}
