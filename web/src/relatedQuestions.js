import { sourceFamily } from '../../shared/explore-sources.mjs';
import { coreText } from '../../shared/question-match.mjs';
import { branchLink } from './router.js';
import { answerEvidence, evidenceContinuations, evidenceReason } from './relatedEvidence.js';
import { educationContinuations, educationProgress, followsEducation } from './educationProgress.js';

// A rule matches what the person did or faced and names the specific question that continues it.
const directContinuations = [
  { evidence: /跨到[^，。]{1,15}(?:做|担任)[^，。]{1,12}|跨行业[^，。]{0,8}(?:求职|找工作)|从[^，。]{1,12}(?:转行|转到)[^，。]{1,12}/u, targets: ['source-2047789930378683464'], reason: '可以接着看已经工作一段时间的人怎样为跨行业求职做准备。' },
  { evidence: /(?:做|开|尝试|摸索|开始)[^，。]{0,5}(?:小生意|做生意|开店|摆摊)|(?:小生意|创业)[^，。]{0,7}(?:客户|订单|收入)/u, targets: ['career-freelance-entrepreneur'], destination: /小生意|做生意/u, reason: '可以接着看别人怎样找到第一批顾客、判断有没有需求。' },
  { evidence: /(?:空窗|空档|离职)[^，。]{0,12}(?:重新找工作|重新求职|拿到面试)|(?:重新找工作|重新求职)[^，。]{0,12}(?:空窗|空档|离职)/u, targets: ['edition-career-gap'], reason: '可以接着看有了空窗之后，别人怎样准备简历和面试。' },
  { evidence: /(?:正在|即将|准备|需要)[^，。]{0,5}(?:带娃|养育孩子|照看孩子)|(?:有了孩子|孩子出生)[^。]{0,22}(?:上班|工作|照看)/u, targets: ['family-care'], reason: '可以接着看照顾孩子后，其他家庭怎样安排工作和日常。' },
  { evidence: /(?:开箱视频|开箱录像|退货单据)[^。]{0,18}(?:留存|留证|退货|退换|异议)|(?:录|留存|保留)[^。]{0,9}(?:开箱视频|开箱录像|付款截图)/u, targets: ['sample-consumer-warranty'], reason: '可以接着看这些交易记录在实际退换时怎样用上。' },
  { evidence: /(?:手机电池|电池健康)[^。]{0,16}(?:异常|掉到|换过|老化|衰减|被改)|(?:手机|旧机)[^，。]{0,12}换电池/u, targets: ['sample-battery'], reason: '可以接着比较查出异常后，换电池和把手机留下当备用机的取舍。' },
  { evidence: /(?:换手机|换机|搬资料)[^。]{0,16}(?:原图|照片|相册|迁移)|(?:相册|照片)[^。]{0,14}(?:换机|搬到新手机)/u, targets: ['sample-phone-transfer'], reason: '可以接着看换机时怎么迁移相册并核对原图。' },
  { evidence: /(?:异地恋|两地分居)[^。]{0,18}(?:搬去|换城市|结束异地|见面)|(?:搬去|结束异地)[^。]{0,9}(?:一起住|对方|同城)/u, targets: ['rel-next-moving'], reason: '可以接着看决定结束异地时，别人怎么选由谁搬。' },
  { evidence: /(?:考研|报名|备考)[^。]{0,22}(?:工作多年|注意力|体力|下班后)|(?:下班后|上班期间)[^。]{0,10}(?:备考|自学|学习)/u, targets: ['sample-adult-study'], reason: '可以接着看上班时怎样在工作、学习和休息之间排时间。' },
  { evidence: /(?:单程|每天|跨城)[^。]{0,13}(?:通勤|往返)[^。]{0,13}(?:一小时|分钟)|(?:住|租房)[^。]{0,12}(?:通勤)[^。]{0,15}(?:一小时|分钟)/u, targets: ['sample-commute-transit'], reason: '可以接着比较每天花这么久在路上时，是否值得搬近工作地点。' },
  { evidence: /(?:隔音|噪声|噪音)[^。]{0,13}(?:窗户|墙体|楼道)|(?:临街|窗户|墙体)[^。]{0,13}(?:隔音|噪音|噪声)/u, targets: ['source-2110691897027072243'], reason: '可以接着看怎样在看房时判断声音从哪里进来。' },
  { evidence: /(?:迁移|换机)[^。]{0,24}(?:独立备份|确认迁移无误)|(?:独立备份|备份副本)[^。]{0,20}(?:后才清理|数据找回)/u, targets: ['source-p-2081335824705234846'], reason: '可以接着看同步和独立备份有什么区别，怎样确认文件真的能找回。' },
  { evidence: /(?:搬|换住处)[^。]{0,12}(?:离地铁站近|靠近公司)|(?:离地铁站近|靠近公司)[^。]{0,13}(?:搬家|搬过去)/u, targets: ['source-646909951'], reason: '可以接着比较搬到公司附近究竟省下多少通勤时间。' },
  { evidence: /开箱[^。]{0,12}(?:连续记录|保留录像)|(?:连续记录|保留录像)[^。]{0,15}(?:机身编号|商品清单)/u, targets: ['sample-consumer-warranty'], reason: '可以接着看发现实物不符时，买家怎样用开箱和订单记录处理退换。' },
  { evidence: /(?:高考|备考)[^。]{0,12}(?:又复读|坚持复读|决定复读)|连续[^，。]{1,7}(?:复读|参加高考)/u, targets: ['repeat-or-enroll'], reason: '可以接着对照其他复读者怎样判断再花一年是否值得。' },
  { evidence: /(?:刚毕业|应届|校招)[^。]{0,20}(?:第一份|首份)(?:工作|岗位)|(?:正在|还没)[^，。]{0,8}(?:找|选|定)[^。]{0,6}(?:第一份|首份)工作/u, targets: ['first-job-company'], reason: '可以接着对照刚入行时试过不同平台的经历。' },
];
const branchTopics = {
  'vocational-school/vocational': [
    { id:'associate-next', branch:'upgrade', title:'读完大专后，想专升本会经历什么？', reason:'走职校升学路线后，可以接着读专升本的实际经历。' },
    { id:'work-before-college', branch:'skills', title:'职校毕业先学手艺、进入职场，后来怎么样？', reason:'如果升学不是唯一目标，也可以对照先学技能、进入职场的选择。' },
  ],
  'vocational-school/academic': [
    { id:'school-arts-vs-science', title:'上了普高后，分科或选科会怎样影响后来？', reason:'读普高后的下一次重要选择是选科。' },
    { id:'college-major', title:'读完高中，怎么选一个愿意学下去的专业？', reason:'如果已经在考虑报志愿，接着看专业选择如何落到大学和工作。' },
  ],
};

const reviewed = {
  'later-35-layoff-paths': [
    [/夜车|双城通勤|上海写 Vue/, ['source-2042260787004176323','source-626815849','sample-commute-transit']],
    [/35 岁考上|企业干了 14 年/, ['public-or-company']],
    [/程序员群像/, ['source-2042260787004176323','source-2047789930378683464','edition-career-pivot']],
    [/接小项目/, ['career-freelance-entrepreneur','freelance-or-employment','edition-career-gap']],
  ],
  'network:commute': [
    [/孩子出生|退租|常住惠州/, ['family-care']],
    [/每天通勤|可以接受/, ['source-p-2088557418854850828','sample-commute-bike','source-646909951']],
  ],
  'network:housing': [[/已.{0,2}租住|孩子在附近上学/, ['family-care']]],
  'network:shenzhen': [[/已在老家成家/, ['source-2031838118991618946']]],
};

const key = title => coreText(title).replace(/职校|职高|中专/g, '中职').replace(/还是|或者|与|和|选|读/g, '');
const peopleFor = branch => branch.narrators ?? branch.answers ?? [];
const sourcesFor = (item, branch) => (branch ? [branch] : item?.branches ?? item?.routes ?? []).flatMap(peopleFor)
  .map(reader => sourceFamily(reader.sourceUrl ?? reader.url)).filter(Boolean);
const text = x => typeof x === 'string' ? x.trim() : '';
function describe(person,item) {
  if (item.readingMode==='archive' && (item.branches??[]).flatMap(peopleFor).length>1) {
    return {ending:text(person?.excerpt),title:''};
  }
  const summary=text(person?.summary);
  const parts=summary.split(/\n\s*\n/).filter(Boolean);
  const last=parts.filter(p=>!/^原文|^材料|^以上|^原材料/.test(p)).at(-1);
  const ending=text(person?.end?.text ?? person?.journey?.end) || text(person?.scenes?.at(-1)?.text) || last || '';
  return { ending, title:text(person?.title) };
}

export function recommendedQuestions(item, person, branch, catalog = [], visited = [], verified = [], {max=4}={}) {
  const prior = new Set([item.id, ...visited]);
  const currentSource = sourceFamily(person?.sourceUrl ?? person?.url ?? person?.source);
  const usedSources = new Set([currentSource].filter(Boolean));
  const currentTitle = key(item.title);
  const seen = new Set();
  for(const row of catalog) if(prior.has(row.id)&&row.id!==item.id)
   for(const url of sourcesFor(row))seen.add(url);
  const candidates = new Map(catalog.filter(row => !prior.has(row.id) && !row.isHot && !row.isPrivateImport && key(row.title) !== currentTitle).map(row => [row.id, row]));
  const choices = [], used = new Set();
  const {ending,title}=describe(person,item);
  const evidence = answerEvidence(person,item);
  const progress = educationProgress(evidence,ending);
  const add = (id, { branch: routeId, href, title, reason, knownSources } = {}) => {
    if (used.has(id) || prior.has(id) || choices.length >= max || !reason || !followsEducation(progress,id,routeId)) return;
    const destination = candidates.get(id);
    const routes = destination?.branches ?? destination?.routes ?? [];
    const selected = routeId ? routes.find(route => route.id === routeId) : undefined;
    const people = (selected ? [selected] : routes).flatMap(peopleFor);
    const sources=knownSources??sourcesFor(destination, selected);
    if (!href && (!people.length || !sources.length || (routeId && !selected))) return;
    if (sources.length && sources.every(url=>usedSources.has(url)||seen.has(url))) return;
    used.add(id); for(const url of sources)usedSources.add(url);
    choices.push({ title: title ?? destination.title, href: href ?? branchLink(destination, selected?.id), reason });
  };

  for (const candidate of verified) add(candidate.id, candidate);
  if (verified.length && choices.length && !item.id.startsWith('network:')) return choices;
  for(const link of person?.nextLinks??[]) add(link.to,link);
  // Reviewed continuations can opt out of broader suggestions.
  if (person?.nextLinksOnly) return choices;
  for (const next of educationContinuations(progress)) {
    if (!used.has(next.insteadOf)) add(next.id,next);
  }
  for (const candidate of branchTopics[item.id+'/'+branch?.id]??[]) add(candidate.id,candidate);
  const chosenReview=(reviewed[item.id]??[]).find(([re])=>re.test([ending,title].join(' ')));
  for(const id of chosenReview?.[1]??[]){
    const reasons={
      'later-35-layoff-paths':'从这位答主写到的过渡处境，继续对照另一种工作或生活安排。',
      'network:commute':'换一个角度算通勤、住处与家里时间的账。',
      'network:housing':'租住选择已经落到一家人的日常，接着看上学与照看安排。',
      'network:shenzhen':'已经在老家成家但仍想回深圳，可以比较异地工作的现实代价。',
    };
    const specific={
      'source-2042260787004176323':'岗位或收入中断后，接着对照降薪接工作和留出空窗期的取舍。',
      'source-626815849':'此前工作和生活跨城，接着比较再找异地工作时要算清哪些条件。',
      'bigtech-vs-civil-service':'这位答主从企业考入体制，接着看不同工作环境的取舍。',
      'public-or-company':'已经进了体制，也可以对照后来选择继续留下或回企业的人。',
      'sample-commute-transit':'住处和工作地分开后，比较长通勤和搬近公司的取舍。',
      'family-care':'孩子出生改变了住处安排，也可以继续看照顾孩子时怎样安排工作。',
    };
    add(id,{reason:specific[id]??reasons[item.id]});
  }

  for (const {evidence,targets,destination,reason} of directContinuations) {
    const basis = ending.match(evidence)?.[0];
    if (!basis || (targets.includes('first-job-company') && /回来后|重返|转行|跨到|又辞了/.test(ending))) continue;
    const ids = destination ? [...targets,...[...candidates.values()].filter(row=>destination.test(row.title)).map(row=>row.id)] : targets;
    for (const id of ids) {
      const before = choices.length;
      add(id,{reason:'答主写到「'+basis+'」。'+reason});
      if (choices.length > before) break;
    }
  }

  if (!choices.length) {
    for (const match of evidenceContinuations(item,person,candidates,ending,evidence)) {
      const before = choices.length;
      add(match.id,{reason:evidenceReason(match)});
      if (choices.length > before) break;
    }
  }
  return choices;
}
