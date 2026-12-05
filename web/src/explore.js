import {sourceFamily,asExploreCollections} from '../../shared/explore-sources.mjs';
import {sourceRef} from '../../shared/ask-schema.mjs';
import {branchLink,parseHash} from './router.js';
import {networkContext} from './network.js';

const axes=[
 ['升学与专业','升学|考研|读研|出国|大学|专业|保研|graduate|university|major'],
 ['成长与上学','上学|入学|幼儿园|走读|住校|家长|孩子|童年|中学|教育|school|education|childhood'],
 ['找工作与转行','面试|空窗|转行|职业|毕业|跳槽|职场|就业|入职|first-job|career-change'],
 ['做工方式与生活','大厂|体制|自由职业|外企|创业|退休|裸辞|加班|FIRE|retirement'],
 ['居住与城市','房租|租房|搬家|买房|租住|合租|独居|房间|住房|安家|住房成本|housing|relocate|return-home'],
 ['通勤与出行','骑车|骑行|地铁|搬远|通勤|公交|住得|上班路|坐车|来回|往返|跨城|commute'],
 ['家人与关系','父母|异地|家人|关系|家庭|感情|养老|照护|育儿|family|relationships'],
 ['开支与取舍','预算|账单|价格|花费|开销|支出|成本|省钱|降薪|budget'],
 ['二手与验货','二手|捡漏|验机|翻新|验货|闲鱼|refurbish|used-phone'],
 ['设备维护','家电|维修|售后|坏了|故障|电池|清洁|repair|battery'],
 ['影像与表达','相机|摄影|收音|剪辑|视频|麦克风|拍摄|素材|后期|camera|audio|video'],
 ['资料与数字生活','手机|电脑|备份|迁移|相册|NAS|存储|网盘|文件|backup|transfer|storage'],
 ['日常居家','宠物|养猫|做饭|厨房|空气|霉菌|潮湿|照明|隔音|通风|卧室|吸尘|coffee|balcony'],
 ['旅行与户外','旅行|行李|旅行箱|徒步|跑步|户外|露营|出行|博物馆|旅行计划|travel'],
 ['自学与兴趣','学英语|学习|自学|阅读|图书馆|锻炼|非虚构|画画|兴趣|开源|volunteer|adult-study'],
].map(([label,pattern])=>[label,new RegExp(pattern,'i')]);
const cats={
 childhood:['school','relationships'],school:['childhood','university','hobbies'],university:['school','career','creative'],
 career:['university','city','relationships','later','creative'],city:['career','relationships','shopping','travel','later','hobbies'],
 relationships:['city','later','hobbies'],later:['relationships','career','city','hobbies'],shopping:['tech','creative','city','hobbies'],
 tech:['shopping','creative','hobbies'],creative:['tech','shopping','hobbies','university'],travel:['city','hobbies','creative','culture'],
 culture:['travel','hobbies','school'],hobbies:['travel','culture','shopping','relationships','creative'],research:[],
};
const tones=['blue','jade','amber','violet'];
function plain(v){return String(v??'').trim().replace(/\s+/gu,' ');}
function facets(v){return axes.flatMap(([label,re])=>re.test(v)?[label]:[]);}
function descriptor(item){
 const people=(item.branches??[]).flatMap(b=>b.answers??b.narrators??[]);
 const urls=[item.sourceUrl,...people.map(p=>p.sourceUrl??p.url)];
 const sources=[...new Set(urls.map(sourceFamily).filter(Boolean))];
 const keys=facets([item.title,item.premise,...(item.topics??[]),...people.map(p=>p.title)].join(' '));
 return {item,sources,keys};
}
let indexedCatalog=null, index=[];
export function exploreIndex(catalog){
 if(catalog!==indexedCatalog){
  indexedCatalog=catalog;
  index=catalog.filter(item=>item.branches?.some(b=>(b.answers??b.narrators??[]).length))
   .map(descriptor).filter(d=>d.sources.length);
 }
 return index;
}
export function activeVisit(flight){
 const end=flight.stops.findIndex(s=>s.href===flight.trailCursor);
 return flight.stops.slice(0,end+1).map(s=>({...s,route:parseHash(s.href)}));
}
function personText(person){
 return [person?.end?.text,person?.journey?.end,person?.scenes?.at(-1)?.text,person?.summary,person?.title,person?.excerpt].filter(Boolean).join(' ');
}
export function makeExploreSeed(item,person,branch,preferred=[]){
 const target=personText(person);
 const topicKeys=facets([item.title,...(item.topics??[])].join(' '));
 const personKeys=facets(target);
 const seen=new Set([sourceFamily(person?.sourceUrl??person?.url??person?.source),sourceFamily(item.sourceUrl)].filter(Boolean));
 const searchBase=plain(item.title).replace(/[？?]+$/,'').slice(0,60);
 const prompt=[...personKeys.filter(v=>!topicKeys.includes(v)),...topicKeys].slice(0,2);
 return {id:item.id,title:item.title,category:item.category,topicKeys,personKeys,seen,
   query:plain([searchBase,...prompt].join(' ')).slice(0,90),preferred:[
    ...preferred,...(person?.next??[]).map(to=>({to})),...(item.links??[]),
   ]};
}
export function nextExplore(seed,catalog,trail=[],limit=4){
 const discovered=new Set([seed.id,...trail.map(r=>r.id)]);
 const indexed=exploreIndex(catalog);
 const readSources=new Set([...seed.seen]);
 // If an earlier topic aggregates many different questions, exclude the actual
 // selected answer's source. A prior galaxy ID itself is always excluded.
 for(const stop of trail){
  const prior=indexed.find(d=>d.item.id===stop.id);
  const person=stop.route?.person&&prior?.item.branches.flatMap(b=>b.answers??b.narrators??[]).find(p=>String(p.id??sourceRef(p.url)?.id)===stop.route.person);
  const pilot=stop.route?.page==='network'?networkContext(stop.route)?.person:null;
  const currentSource=sourceFamily(person?.sourceUrl??person?.url??pilot?.source);
  if(currentSource)readSources.add(currentSource);
 }
 const explicit=new Map(seed.preferred.map(({to,reason},i)=>[to,{reason,priority:90-i}]));
 const candidates=[];
 const seenTitles=new Set([plain(seed.title).replace(/[？?]/g,'')]);
 for(const d of indexed){
  const {item,sources,keys}=d;
  if(discovered.has(item.id)||sources.every(s=>readSources.has(s)))continue;
  const fromAnswer=keys.filter(k=>seed.personKeys.includes(k));
  const fromTopic=keys.filter(k=>seed.topicKeys.includes(k));
  const same=seed.category&&seed.category===item.category;
  const nearby=cats[seed.category]?.includes(item.category);
  const fixed=explicit.get(item.id);
  const tier=fixed?3:fromAnswer.length||fromTopic.length?2:same||nearby?1:0;
  const weight=(fixed?.priority??0)+fromAnswer.length*11+fromTopic.length*9+(same?5:0)+(nearby?2:0)+(item.provenance==='live'?2:0);
  const label=fixed?'精选接续':tier===2?'相关发散':tier===1?'邻近主题':'换个方向';
  const key=fromAnswer.find(k=>!seed.topicKeys.includes(k))??fromAnswer[0]??fromTopic[0];
  const reason=fixed?.reason??(key?('可以沿着「'+key+'」换个角度继续看。'):tier===1?'从当前领域延伸，不是同一个人的后来。':'已切换主题，开启一个新的问题方向。');
  candidates.push({id:item.id,title:item.title,href:branchLink(item),sourceUrl:sources.find(s=>!readSources.has(s)),category:item.category,label,reason,weight,tier,provenance:item.provenance});
 }
 const out=[], used=new Set(), categories=new Set();
 for(const c of candidates.sort((a,b)=>b.tier-a.tier||b.weight-a.weight||a.id.localeCompare(b.id))){
  const titleKey=plain(c.title).replace(/[？?]/g,'');
  if(out.length>=limit||used.has(c.sourceUrl)||seenTitles.has(titleKey))continue;
  if(out.length>=2 && categories.has(c.category) && candidates.some(t=>t.tier===c.tier&&!categories.has(t.category)&&!used.has(t.sourceUrl)))continue;
  used.add(c.sourceUrl);seenTitles.add(titleKey);categories.add(c.category);out.push({...c,tone:tones[out.length%tones.length]});
 }
 // The fourth slot can surface a genuinely related new sourced direction,
 // without displacing the top existing curated routes.
 if(limit===4&&!out.some(x=>x.provenance==='archive')){
  const alternative=candidates.find(c=>c.provenance==='archive'&&c.tier>=2&&
    !out.some(x=>x.sourceUrl===c.sourceUrl||plain(x.title).replace(/[？?]/g,'')===plain(c.title).replace(/[？?]/g,'')));
  if(alternative){
   const pos=Math.min(out.length,3);
   if(out[pos]?.tier!==3)out[pos]={...alternative,tone:tones[pos]};
  }
 }
 return out;
}

const sessionKey='zhitu-explore-index-v1';
export function readExploreSession(storage=globalThis.sessionStorage){
 try{return asExploreCollections(JSON.parse(storage?.getItem(sessionKey)||'[]'),{live:true});}catch{return [];}
}
export function keepExploreSession(rows,storage=globalThis.sessionStorage){
 let old=[];
 try{const raw=JSON.parse(storage?.getItem(sessionKey)||'[]');if(Array.isArray(raw))old=raw;}catch{}
 const checked=asExploreCollections(rows,{live:true});
 const ids=new Set(checked.map(r=>r.id));
 const raw=[...(Array.isArray(rows)?rows.filter(r=>ids.has(r?.id)):[]),...old.filter(r=>r?.id&&!ids.has(r.id))].slice(0,100);
 try{storage?.setItem(sessionKey,JSON.stringify(raw));}catch{}
 return checked;
}
