// Read the same active trail that draws the navigation rail. Its saved tail is
// deliberately kept for Back/Forward but is not part of a rewound exploration.
const kinds = new Set(['galaxy','planet']);
const tones = new Set(['blue','jade','amber','violet','rose','cyan']);
const nodeTitle = text => typeof text === 'string' ? Array.from(text.trim()).slice(0, 160).join('') : '';
const topicKey = node => {
 const pilot = /^#\/network\/([^/?#]+)/u.exec(node.href);
 return pilot ? 'network:'+pilot[1] : node.id || node.href.split('?')[0].split('/').slice(0,3).join('/');
};
export function atlasOf(flight, fallback = []) {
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
 return {nodes,galaxies:galaxies.length,planets:nodes.length-galaxies.length,jumps,topic:galaxies[0]?.title??nodes[0]?.title??''};
}
