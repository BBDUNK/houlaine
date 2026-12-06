import { editorialChoices } from './demoContinuation.js';
import { sourceFamily } from '../../shared/explore-sources.mjs';
import { coreText } from '../../shared/question-match.mjs';
import { branchLink } from './router.js';

// Each row is a circumstance / concrete consideration, not a broad interest tag.
// Archive query prefixes map the verified sources to that specific consideration.
const situations = {
  cut: [/被裁|裁员|失业|空窗|降薪|裸辞|被优化/u, '收入或工作发生变化后，可以比较求职期间的取舍。', ['source-2042260787004176323','source-2092589652817532360','edition-career-gap','career-break']],
  business: [/创业|小生意|做生意|开店|摆摊|副业|独立开发|市场价值/u, '如果已经开始验证自己的收入来源，可以接着对照小生意和就业的真实取舍。', ['career-freelance-entrepreneur','freelance-or-employment','public-or-company','post-cubicle-three']],
  pivot: [/转行|换行业|跨领域|一边找工作|接小项目|学门手艺|做副业|市场价值|创业|独立开发|小生意/u, '换方向时，可以接着比较技能准备和试错成本。', ['source-2047789930378683464','edition-career-pivot','career-freelance-entrepreneur','sample-adult-study']],
  public: [/考公|考编|公务员|体制内|上岸/u, '如果关注转入体制后的得失，可接着对照两种工作经历。', ['bigtech-vs-civil-service','public-or-company','later-35-layoff-paths']],
  employer: [/外企|大厂|小公司|轮岗|加班|换团队|企业工作/u, '工作方式不同，可以继续比较平台、节奏和岗位。', ['career-foreign-vs-bigtech-startup','first-job-company','post-cubicle-three']],
  relocate: [/回老家|回县城|返乡|回乡|异地工作|异地跳槽|跨城(工作|就业)|搬去|深圳做开发/u, '换城市时，工资、房租和家人的安排要一起算。', ['source-2031838118991618946','source-626815849','edition-county-return','city-three-tiers']],
  commute: [/通勤|每天往返|夜车|通勤到|坐地铁|骑行|骑车|跨城上班/u, '当住处和工作分开，下一问是每天花在路上的时间值不值。', ['sample-commute-transit','source-2051273350375274448','source-646909951','sample-commute-bike']],
  ride: [/骑行|骑车|自行车|骑电动车/u, '如果想把骑行变成日常，路线和车辆状况比单次速度更重要。', ['source-2064231032883247081','source-2050460283018142495','sample-cycling-gear','sample-commute-bike']],
  housing: [/买房|房贷|住房|房价|租房|搬家|租住|房租|临街/u, '住在哪里还没定，可以接着看租买支出和看房条件。', ['sample-rent-inspect','city-buy-vs-rent-mortgage','source-21226201','source-2110691897027072243']],
  cohabit: [/合租|室友|同住|独居|一个人(住|租)/u, '搬进去以后，下一问是怎样把共享空间和个人边界谈清楚。', ['source-2108517710493640272','source-12733180158','solo-or-roommates','sample-cook-kit']],
  sleep: [/噪声|噪音|隔音|临街|睡眠|窗缝|墙体/u, '如果安静程度会影响是否住下，先区分窗户、墙和楼道的声音。', ['source-2110691897027072243','source-14090392468','sample-bedroom']],
  moisture: [/潮湿|发霉|漏水|通风/u, '租房遇到潮湿，下一问是怎样记录问题并沟通修复。', ['source-2069405507849282109','source-p-2107967529813660921','sample-rent-inspect']],
  kids: [/带娃|孩子.{0,5}(上学|上幼儿园|入园)|幼儿园|托育|养娃|接送/u, '孩子就学或照看已经成了实际约束，可以继续比较入园准备和工作安排。', ['source-2094440911790985403','source-2066779053881930319','family-care']],
  parents: [/父母|养老|照护|陪诊|家乡的老人/u, '异地工作时，可以接着看家里需要照护时怎么分工。', ['source-614409286','source-395483790','edition-parent-care']],
  family: [/成家|结婚|异地恋|伴侣|一起生活|分开住/u, '如果地点选择影响伴侣，可以继续看分开住与搬到一起的经历。', ['long-distance-relationship','edition-distance-love','thirty-relationship-three']],
  dating: [/表白|告白|确认关系|暧昧|初恋|喜欢的人|谈恋爱|朋友变恋人/u, '还在确认是否进入关系，可以接着比较主动表达、放慢速度和边界。', ['high-school-love','thirty-relationship-three','single-or-marriage']],
  conflict: [/吵架|争吵|冷战|道歉|分歧|沟通|争执|修复|信任/u, '读到分歧时，可以继续问对方如何表达、什么时候该停下来，以及信任怎样修复。', ['long-distance-relationship','edition-distance-love','thirty-relationship-three']],
  breakup: [/分手|失恋|复合|断联|放下前任|走出一段感情/u, '关系告一段落，可以继续对照重新联系和独自恢复的不同选择。', ['edition-distance-love','thirty-relationship-three','single-or-marriage']],
  boundaries: [/边界|个人空间|干涉|控制欲|隐私|独处/u, '相处的边界不只看关系远近，还要看生活空间与现实分工。', ['solo-or-roommates','edition-solo-living','single-or-marriage']],
  marriage: [/结婚|婚姻|婚前|彩礼|生孩子|养育|丁克|已婚|未婚/u, '涉及共同生活的长期承诺，可以继续看怎么谈钱、照护和要不要孩子。', ['rel-dink-vs-children','family-care','rel-single-vs-marriage-30s']],
  school: [/普高|职高|职校|中考|职教|中专/u, '已选中学路线，可以往下看具体的升学方式。', ['associate-next','school-arts-vs-science','repeat-or-enroll']],
  associate: [/专升本|升本|读大专|专科|单招|高职/u, '如果想补学历，可以接着对照专升本和先就业带来的变化。', ['associate-next','work-before-college','graduate-or-work']],
  grad: [/读研|考研|研究生|保研|读博|跨考|硕士|实验室/u, '继续深造时，下一步通常落在专业、实习或毕业去向。', ['source-661361999','source-639345718','edition-postgrad-next','univ-phd-vs-work']],
  study: [/自学|持续学|准备(考试|面试)|复习|业余|技能|备考/u, '有新目标之后，可以看看怎样留出稳定时间去做。', ['sample-adult-study','source-6129520200','sample-open-source','sample-reading-habit']],
  laptop: [/笔记本|电脑|轻薄本|游戏本|macbook/iu, '选到具体机器以后，可以看验机、桌面和实际使用条件。', ['sample-refurbished-computer','source-p-2064520214360880027','sample-monitor','sample-workspace']],
  device: [/手机|备用机|换电池|续航|验机|激活锁|换新机/u, '买到或换下一台设备之后，下一步是拆开比较续航、搬数据和售后。', ['sample-battery','sample-electronics-reuse','sample-phone-transfer','sample-consumer-warranty']],
  transfer: [/迁移|换机|抹掉|相册|原图/u, '换机不是备份，接着看看如何确认照片没丢。', ['source-p-2091891801598777325','sample-phone-transfer','sample-photo-backup','source-p-2081335824705234846']],
  backup: [/备份|网盘|NAS|硬盘|断点续传|整理素材/iu, '备份方案定了，还可以继续看怎么整理、核对和恢复。', ['sample-photo-backup','sample-storage','source-2015748056121890401','source-p-1981438800732385366','sample-creative-storage']],
  video: [/相机|镜头|拍摄|摄影|收音|麦克风|剪辑|素材|修图/u, '手里已经有拍摄设备或素材，可以继续处理实际遇到的一道工序。', ['sample-audio-kit','sample-edit-video','sample-creative-storage','source-27989246','sample-camera-kit','source-p-2099096120429392934']],
  setup: [/工位|显示器|桌面|屏幕|灯光|照明|遮光/u, '设备能用了，下一步可以看桌面布置和每天使用的体验。', ['sample-monitor','sample-workspace','sample-lighting','sample-eye-comfort']],
  homegear: [/家电|扫地机|洗地机|洗烘|小电器|滤芯|清洁设备/u, '买入只是开始，可继续看空间、维护和修换成本。', ['sample-rent-gear','source-2065759848747348855','source-p-2072339232727815110','sample-repair','sample-vacuum']],
  pet: [/养猫|猫砂|猫毛|宠物|浮毛/u, '考虑继续养或领养之后，下一问是经常出现的清理和开销。', ['sample-home-pet-clean','source-630690603','sample-air-purifier','edition-cat-life']],
  cook: [/厨房|厨具|做饭|下厨|开火|食材/u, '开始做饭后，可以问哪些工具值得留下、哪些不用买。', ['sample-cook-kit','edition-home-cooking','sample-rent-gear']],
  travel: [/旅行|行李|出发前|徒步|露营|背包/u, '下一次出门前，可以接着看路线、打包和实际装备。', ['sample-travel-pack','sample-travel-plan','source-1915314668878135757','edition-first-hike']],
  reading: [/读书|自习|图书馆|读一本|阅读器/u, '有阅读空间或设备后，可以看看怎么把阅读留下来。', ['sample-reading-habit','sample-eye-comfort','source-p-648303441','sample-adult-study']],
};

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

// Editorial links from a concrete situation to a distinct next decision.
// Reciprocal links that have already been read are hidden by the trail.
const extensions = {
  'sample-used-phone': [
    ['sample-battery','验机时如果发现电池老化，先比较换电池与换机的成本。'],
    ['sample-consumer-warranty','如果验出实物和描述不符，先了解怎样留证、退换。'],
    ['sample-electronics-reuse','验机通过并决定留用后，可以看看换下来的旧机怎样处理。'],
    ['sample-phone-transfer','验机通过、准备正式使用时，下一步是把旧机资料安全迁过来。'],
  ],
  'sample-phone-transfer': [['source-p-2091891801598777325','迁完不等于迁全，可以继续核对相册原图是否完整。']],
  'source-p-2091891801598777325': [['source-p-2081335824705234846','原图已迁到新机，下一步是分清同步和独立备份。']],
  'source-p-2081335824705234846': [['source-2015748056121890401','确认同步不是备份后，可以比较个人长期方案。']],
  'source-2015748056121890401': [['source-p-1981438800732385366','有了备份方案，还要看磁盘故障时能不能恢复。']],
  'source-p-1981438800732385366': [['source-2062624593932543847','恢复出问题之后，可以回过头比较容易维护的存储方案。']],
  'source-2062624593932543847': [['source-p-2111811398498108789','如果长期保存的是拍摄素材，下一个问题是项目归档。']],
  'source-p-2111811398498108789': [['source-27989246','一次拍摄的素材归档之后，可以接着看多个项目如何统一管理。']],
  'source-27989246': [['sample-edit-video','把素材分类落实到剪完一条视频。']],
  'sample-edit-video': [['sample-audio-kit','如果剪辑被前期收音拖累，可以回到收音环节找办法。']],
  'sample-audio-kit': [['source-1969537284803105374','若从录制转向直播，接着看收音设备在直播场景的取舍。']],
  'sample-commute-transit': [['source-646909951','若决定换住处，下一步要算搬到公司附近的得失。'],['source-2064231032883247081','不搬也能换通勤方式，看看骑行路线和安全怎么规划。']],
  'source-646909951': [['sample-rent-inspect','搬近工作地点前，还得把实际看房条件列清楚。']],
  'sample-rent-inspect': [['source-2110691897027072243','日后最难补救的看房遗漏之一是隔音，专门看一次怎样现场判断。']],
  'source-2110691897027072243': [['source-2104893690330330416','发现房间不安静后，可进一步判断是否来自墙体。']],
  'source-2104893690330330416': [['source-14090392468','如果排除墙体并且靠近街道，可以具体看看窗户噪音。']],
  'source-14090392468': [['sample-bedroom','临街问题不只和窗有关，接着看住进去后怎样调整整个卧室。']],
  'sample-bedroom': [['sample-lighting','处理噪音后，卧室舒适度也可能受到灯光和遮光影响。']],
  'sample-lighting': [['source-655280880','改善灯光后，可以继续看看书桌怎样布置得适合长时间使用。']],
  'source-655280880': [['sample-adult-study','有了能学习的空间，最好接着看上班后如何腾出时间。']],
  'sample-adult-study': [['source-6129520200','在家很难专心时，可以对比付费自习室的实际体验。']],
  'source-6129520200': [['source-p-648303441','如果不想持续付费，可以对照社区图书馆这类公共空间。']],
  'source-p-648303441': [['sample-reading-habit','找到愿意去的地方后，下一个问题是把读书变成习惯。']],
  'source-2042260787004176323': [['source-2092589652817532360','如果暂时不接降薪工作，可以先把空窗期安排下来。'],['source-2047789930378683464','如果不想继续原岗位，可以进一步看跨行业求职。']],
  'source-2092589652817532360': [['edition-career-gap','空窗期怎么安排是一回事，重新面试时怎么解释是下一关。']],
  'edition-career-gap': [['source-2047789930378683464','如果回原行业机会少，再看看换行业要提前准备什么。']],
  'source-2047789930378683464': [['source-639345718','如果技能门槛需要补上，可以对照去实习还是读研。']],
  'source-639345718': [['source-661361999','如果选了跨专业读研，还会遇到实习、就业的准备。']],
  'source-661361999': [['sample-open-source','找开发岗位前也可比较把项目想法变成实际贡献的经历。']],
  'sample-open-source': [['sample-adult-study','开始贡献以后，还需要把学习和维护安排进工作日。']],
};

const reviewed = {
  'later-35-layoff-paths': [
    [/夜车|双城通勤|上海写 Vue/, ['source-2042260787004176323','source-626815849','sample-commute-transit']],
    [/35 岁考上|企业干了 14 年/, ['bigtech-vs-civil-service','public-or-company','sample-adult-study']],
    [/程序员群像/, ['source-2042260787004176323','source-2047789930378683464','edition-career-pivot']],
    [/接小项目/, ['career-freelance-entrepreneur','freelance-or-employment','edition-career-gap']],
  ],
  'network:commute': [
    [/孩子出生|退租|常住惠州/, ['sample-commute-transit','family-care','sample-rent-inspect']],
    [/每天通勤|可以接受/, ['source-p-2088557418854850828','sample-commute-bike','source-646909951']],
  ],
  'network:housing': [[/已.{0,2}租住|孩子在附近上学/, ['family-care','source-2094440911790985403','sample-rent-inspect']]],
  'network:shenzhen': [[/已在老家成家/, ['source-2031838118991618946','edition-county-return','long-distance-relationship']]],
};

const key = title => coreText(title).replace(/职校|职高|中专/g, '中职').replace(/还是|或者|与|和|选|读/g, '');
const peopleFor = branch => branch.narrators ?? branch.answers ?? [];
const sourcesFor = (item, branch) => (branch ? [branch] : item?.branches ?? item?.routes ?? []).flatMap(peopleFor)
  .map(reader => sourceFamily(reader.sourceUrl ?? reader.url)).filter(Boolean);
const text = x => typeof x === 'string' ? x.trim() : '';
function describe(person) {
  const summary=text(person?.summary);
  const parts=summary.split(/\n\s*\n/).filter(Boolean);
  const last=parts.filter(p=>!/^原文|^材料|^以上|^原材料/.test(p)).at(-1);
  const ending=text(person?.end?.text ?? person?.journey?.end) || text(person?.scenes?.at(-1)?.text) || last || '';
  return {ending, title:text(person?.title), account:[text(person?.title),...parts,...(person?.scenes??[]).slice(-2).map(s=>text(s.text))].join(' ')};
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
  const {ending,title,account}=describe(person);
  const archiveTopic=item.readingMode==='archive'?item.title:'';
  const matched = Object.entries(situations).map(([id, [signal, reason, targets]])=>({
    id, reason, targets, signal, score:(signal.test(ending)?8:0)+(signal.test(title||archiveTopic)?5:0)+(signal.test(account)?2:0),
  })).filter(m=>m.score>=5).sort((a,b)=>b.score-a.score);
  const add = (id, { branch: routeId, href, title, reason, knownSources } = {}) => {
    if (used.has(id) || prior.has(id) || choices.length >= max || !reason) return;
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
  for (const candidate of branchTopics[item.id+'/'+branch?.id]??[]) add(candidate.id,candidate);
  const chosenReview=(reviewed[item.id]??[]).find(([re])=>re.test([ending,title].join(' ')));
  for(const id of chosenReview?.[1]??[]){
    const m=matched.find(group=>group.targets.includes(id));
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
    add(id,{reason:specific[id]??m?.reason??reasons[item.id]});
  }
  // One-source samples already have reviewed, conditional links tied to their specific answer.
  // Do not apply generic topic-level links to different answerers on multi-person pages.
  for(const [id,reason] of extensions[item.id]??[]) add(id,{reason});
  if (item.id.startsWith('rel-next-') || item.id.startsWith('sample-') || (item.branches??item.routes??[]).flatMap(peopleFor).length===1)
    for (const link of item.links ?? []) add(link.to, link);
  for (const id of person?.next ?? []) {
    const m=matched.find(group=>group.targets.includes(id));
    add(id,{reason:m?.reason??'这条关联由编辑从本条知乎内容中选出，可以继续对照下一种经历。'});
  }
  // For range-limited scenarios, use narrow editorial links only after concrete
  // author signals; relationship entry points may offer their reviewed forks early.
  const editorial=editorialChoices(item.id);
  if(item.category==='relationships')for(const link of editorial)add(link.to,link);
  // Give different aspects of the ending a chance; related alternatives of one aspect follow.
  for (let offset=0;offset<7;offset++) for(const group of matched) {
    if(item.id==='vocational-school'&&branch?.id==='academic'&&group.id==='associate')continue;
    const id=group.targets[offset];
    if(id)add(id,{reason:group.reason});
  }
  const variants=[...candidates.values()].flatMap(row=>{
    const titleMatches=matched.filter(group=>group.signal.test(row.title));
    const m=titleMatches[0];
    return m?[{row,m,score:m.score+Math.min(titleMatches.length,3)+(row.id.startsWith('rel-next-')?2:0)}]:[];
  }).sort((a,b)=>b.score-a.score);
  for(const {row,m} of variants)add(row.id,{reason:m.reason});
  for(const link of editorial)add(link.to,link);
  return choices;
}
