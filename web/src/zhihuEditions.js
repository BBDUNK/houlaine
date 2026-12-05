// Published editions contain reviewed summaries, not raw API payloads.
const questionPattern = /^https:\/\/www\.zhihu\.com\/question\/(\d+)\/?$/;
export function hotGroups(edition, answers = {}) {
  const seen=new Set();
  return (Array.isArray(edition?.items)?edition.items:[]).flatMap(item=>{
    const id=questionPattern.exec(item?.sourceUrl??'')?.[1];
    if (!id || seen.has(id) || typeof item.title !== 'string' || !item.title.trim()) return [];
    seen.add(id);
    return [{
      id:'hot-'+id, title:item.title, category:'culture', topics:[], isHot:true, rank:item.rank,
      sourceUrl:item.sourceUrl, readingMode:'api-summary',
      branches:[{id:'discussion',name:item.title,answers:answers[id]??[]}],
    }];
  });
}
export function editionLink(item) { return '#/answers/'+encodeURIComponent(item.id)+'/discussion'; }
