import {networkGalaxyIds} from './network.js';

// Read the same active trail that draws the navigation rail. Its saved tail is
// deliberately kept for Back/Forward but is not part of a rewound exploration.
const kinds = new Set(['galaxy','planet']);
const tones = new Set(['blue','jade','amber','violet','rose','cyan']);
const nodeTitle = text => typeof text === 'string' ? Array.from(text.trim()).slice(0, 160).join('') : '';
const topicKey = node => {
 const pilot = /^#\/network\/([^/?#]+)/u.exec(node.href);
 return pilot ? 'network:'+pilot[1] : node.id || node.href.split('?')[0].split('/').slice(0,3).join('/');
};
// Count the app's distinct readable question galaxies, not subroutes or authors.
export function atlasUniverse(catalog = []) {
 const playable=catalog.filter(item=>item?.id&&!item.isPrivateImport&&(item.branches??item.routes??[]).some(route=>(route.answers??route.narrators??[]).length));
 if(!playable.length)return null;
 return new Set([...playable.map(item=>item.id),...networkGalaxyIds.map(id=>'network:'+id)]);
}
const progressNumber=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1});
export function atlasCoverageLabel(atlas) {
 if(!Number.isFinite(atlas.coverage))return '本期可读星系总数暂不可用';
 const value=atlas.coverage;
 return value>0&&value<.05 ? '已探索本期星域不足 0.1%' : '已探索本期星域的 '+progressNumber.format(value)+'%';
}
export function atlasOf(flight, fallback = [], universe = null) {
 const stopList=Array.isArray(flight?.stops)?flight.stops:[];
 const cursor=stopList.findIndex(node=>node?.href===flight?.trailCursor);
 const path=cursor>=0?stopList.slice(0,cursor+1):fallback;
 const seen=new Set();
 const nodes=path.flatMap(node=>{
  const title=nodeTitle(node?.title);
  if(!title||!kinds.has(node?.kind)||typeof node.href!=='string'||!node.href.startsWith('#/')||seen.has(node.href))return [];
  seen.add(node.href);
  return [{id:topicKey(node),href:node.href,title,kind:node.kind,tone:tones.has(node.tone)?node.tone:'blue'}];
 });
 const galaxies=nodes.filter(x=>x.kind==='galaxy');
 let previous='',jumps=0;
 for(const galaxy of galaxies){
  if(previous&&galaxy.id!==previous)jumps++;
  previous=galaxy.id;
 }
 const distinctTopics=new Set(galaxies.map(node=>node.id));
 const explored=universe?.size ? [...distinctTopics].filter(id=>universe.has(id)).length : distinctTopics.size;
 const total=universe?.size??0;
 const planets=nodes.length-galaxies.length;
 // Narrative distance: 12 to launch, 36 for a real inter-question jump, 8 per landing.
 const lightYears=nodes.length ? 12+36*jumps+8*planets : 0;
 const coverage=total ? explored/total*100 : null;
 return {nodes,galaxies:galaxies.length,planets,jumps,lightYears,coverage,explored,total,topic:galaxies[0]?.title??nodes[0]?.title??''};
}
