import { categories } from './discovery.js';
import { eligibleBranches } from './galaxy.js';
import { plazaSorts } from './plazaRank.js';

export const readingForms = {
  experience: '个人经历',
  comparison: '多路线对照',
  practical: '实用方法',
};

// Titles and explicit topic IDs define the question's subject. Answer wording is indexed separately.
const definitions = {
  coffee: ['shopping','咖啡器材', /咖啡|手冲|磨豆/u, ['手冲咖啡']],
  familyBoundary: ['relationships','家庭边界', /父母总来|夫妻怎么划界|家长干涉/u, ['家庭边界']],
  workspace: ['culture','学习环境', /长时间工作或学习|舒适又能提高效率的空间/u, ['学习环境']],
  earlyLove: ['school','高中恋爱', /高中时喜欢|高中恋爱|早恋/u, ['早恋']],
  preSchool: ['school','幼儿园入园', /幼儿园|入园|新小班/u, ['托班','入园准备']],
  skills: ['university','实习与就业', /实习|找工作|手艺|补学历/u, ['实习']],
  workPlace: ['career','职场选择', /岗位|大厂|小公司|外企|上班薪资|跳槽/u, ['职场']],
  loveStart: ['relationships','确定关系', /开口|喜欢一个人|恋爱|第一次约会|走到见面/u, ['告白','表白']],
  solo: ['relationships','独居与独身', /独居|独身|一个人住|一个人租房|单身/u, ['独住']],
  repairs: ['city','租屋维护', /租房隔音|隔音差|临街窗户|出租屋|房子里发霉|租房子自己/u, ['房屋隔音']],
  elders: ['later','父母养老与陪诊', /父母.{0,14}(?:看病|养老|生病|怎么照顾)|异地父母|陪父母/u, ['父母养老','陪诊']],
  cooking: ['hobbies','在家做饭', /做饭|厨具|开火|手冲|咖啡/u, ['下厨']],
  growing: ['hobbies','阳台种植', /阳台|种菜/u, ['阳台种菜']],
  money: ['hobbies','记账与预算', /记账|账单|生活预算/u, ['记账']],
  openCode: ['tech','开源实践', /开源/u, ['开源']],
  secondGear: ['shopping','二手设备', /二手笔记本|二手电脑|二手自行车/u, ['二手设备']],
  cultureStudy: ['culture','公共学习空间', /自习室|图书馆|(?:工作或学习).{0,15}空间/u, ['公共自习']],

  vocational: ['school','职高', /职高|中职|职校|中考之后/u, ['中职','职校','中专','职业高中','中等职业学校']],
  boarding: ['school','住校与走读', /住校|走读/u, ['住宿','寄宿']],
  retake: ['school','复读', /复读|高考发挥失常/u, ['再考一年']],
  subjects: ['school','高中选科', /选科|文理分科|学科竞赛/u, ['分科']],
  undergraduate: ['university','本科毕业', /本科毕业|大学毕业/u, ['大学毕业','本科应届']],
  masters: ['university','硕士毕业', /硕士毕业/u, ['研究生毕业','硕士生毕业','研究生毕业后']],
  phd: ['university','读博选择', /读博|考博/u, ['博士申请','申博']],
  collegeUpgrade: ['university','专升本', /专升本|专科毕业/u, ['大专升本']],
  studyAbroad: ['university','留学与读研', /出国深造|出国读研|国内读研|留学/u, ['出国留学','国内外读研']],
  major: ['university','选专业与转专业', /专业|调剂/u, ['转专业','选专业']],
  jobStart: ['career','第一份工作', /第一份工作|刚毕业/u, ['应届求职']],
  change: ['career','转行', /转行|跨领域|换行业|职业变化/u, ['转岗','跨行业']],
  publicJob: ['career','考公考编', /考公|体制|考编/u, ['考公','公务员','事业编']],
  careerBreak: ['career','职场空窗', /空窗|空档|裸辞|被裁|失业/u, ['空窗期']],
  sideBusiness: ['career','创业与自由职业', /创业|小生意|自由职业|独立开发|谋生/u, ['创业','副业','自由职业']],
  rent: ['city','租房与合租', /租房|合租|租住|出租屋|室友/u, ['合租','找房']],
  commute: ['city','通勤', /通勤|跨省上班|往返/u, ['通勤搬家']],
  returnHome: ['city','回乡与换城市', /县城|老家|外地|异地打拼|逃离|离开深圳/u, ['返乡','回县城','回老家']],
  homeBuy: ['city','买房', /买房|房贷/u, ['首付','月供']],
  romance: ['relationships','异地恋', /异地|谁去谁的城市/u, ['两地分居']],
  family: ['relationships','婚姻与育儿', /孩子|育儿|结婚|婚姻|彩礼|家庭|丁克|成家|晚婚/u, ['婚姻','养娃','育儿']],
  communication: ['relationships','相处与边界', /关系|相处|联系|边界|共担|公共空间/u, ['关系边界']],
  farewell: ['relationships','分手与复合', /分手|复合|分开|关系结束/u, ['分手','复合']],
  usedPhone: ['shopping','二手手机', /二手手机|^sample-(?:used-phone|battery|phone-transfer|electronics-reuse|consumer-warranty)$/iu, ['旧手机','二手iPhone','二手机']],
  inspection: ['shopping','现场验机', /验机|sample-used-phone/u, ['验机','到手检查']],
  battery: ['shopping','电池维修', /换电池|电池老化|sample-used-phone/u, ['电池健康','换电池']],
  afterSales: ['shopping','售后退换', /退换|售后|留证|sample-used-phone/u, ['退货','交易留证']],
  appliances: ['shopping','家电选购', /家电|电器|空调|洗地机|洗烘|净化器/u, ['买家电']],
  care: ['hobbies','养宠物', /猫|养宠/u, ['养猫','领养']],
  reading: ['hobbies','学习与阅读', /学习|持续学新东西|英语|读书|图书馆|自习|自学/u, ['读书','自习']],
  sports: ['hobbies','运动', /跑步|骑行|自行车|徒步/u, ['跑步','骑行']],
  devices: ['tech','数码设备', /电脑|手机|路由器|显示器|硬盘|平板/u, ['数码','笔记本电脑']],
  backups: ['tech','数据备份', /备份|网盘|数据迁移|照片.{0,7}迁移|原图迁移|存储方案|NAS|硬盘/iu, ['备份','NAS']],
  audio: ['creative','拍摄与收音', /麦克风|相机|拍摄|Vlog|收音/iu, ['收音','拍摄']],
  edit: ['creative','剪辑与归档', /剪辑|素材|归档|视频/u, ['剪辑','素材归档']],
  travel: ['travel','独自旅行', /独自|旅行|行李|打包/u, ['旅行','轻装']],
  outdoor: ['travel','徒步与露营', /徒步|露营|户外/u, ['露营','徒步']],
  childhood: ['childhood','童年与家庭', /童年|小时候|独生子女|多孩|长大/u, ['童年']],
  retirement: ['later','退休与返聘', /退休|返聘|FIRE|躺平/iu, ['提前退休','FIRE']],
  museums: ['culture','博物馆与公共文化', /博物馆|志愿者|展览/u, ['看展','博物馆']],
};

const tagText = (id) => definitions[id]?.[1];
export const facetValues = (value) => [...new Set(String(value??'').split(',').filter(Boolean))];
const clean = (value) => String(value??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const queryAliases = new Map(Object.entries(definitions).flatMap(([id,[,label,,aliases]])=>
  [label,...aliases].map(alias=>[clean(alias),id])
));
const experience = /亲历|复盘|自述|亲测|作者的经历|个人经历|自己曾|她曾|他曾|作者曾|写下|回想|回忆|回看|作者说|自己的经历|我当时|我以前|用了.{0,7}年|后来.{0,8}(?:发现|回想|决定|去了|开始)/u;
const practical = /怎样|怎么|如何|避坑|方法|清单|步骤|教程|攻略|验机|技巧|什么情况下|有什么好办法|哪些准备|哪些功课|应对|怎么选|有哪些挑战|要注意/u;
const practicalCategories = new Set(['shopping','tech','creative','travel']);
const sharedSubjects = new Set(['vocational','phd','major','jobStart','change','publicJob','careerBreak','sideBusiness','rent','returnHome','usedPhone','inspection','battery','afterSales','backups','devices','audio','edit','outdoor','museums','openCode']);
const experienceExamples = new Set([
  'edition-county-return','edition-cat-life','edition-parent-care','rel-next-first-meet','rel-next-try-again',
]);
const methodsFromGuides = new Set([
  'sample-budget','source-2051273350375274448','source-646909951','source-p-2088557418854850828',
  'source-p-2009729331740571124','source-2031838118991618946','source-626815849','source-639345718',
  'source-1902381825055237675','source-2013415968316081805','source-2019376965262558188','source-p-648303441',
  'source-6129520200','source-2069405507849282109','source-12733180158','source-661046665','source-630690603','source-2053192271688885659',
]);
const legacyFormats = {story:'专题故事',answers:'知乎回答'};

export function addPlazaFacets(item) {
  const branches = eligibleBranches(item,'');
  const people = branches.flatMap(branch=>branch.answers ?? branch.narrators ?? []);
  const tags=Object.entries(definitions).filter(([id,[category,,pattern]])=>
    (category===item.category || sharedSubjects.has(id)) &&
    (pattern.test(item.title) || pattern.test(item.id))
  ).map(([id])=>id);
  const reading = [];
  if (item.format==='story' || experienceExamples.has(item.id) || people.some(person=>person.scenes?.length || experience.test(person.summary??'')) ||
      (!item.readingMode && !practicalCategories.has(item.category) && people.length)) reading.push('experience');
  if (branches.length>=2) reading.push('comparison');
  if (practical.test(item.title) || practicalCategories.has(item.category) || methodsFromGuides.has(item.id) ||
      people.some(person=>/建议|流程|步骤|检查清单|可操作/u.test((person.title??'')+' '+(person.summary??'')))) reading.push('practical');
  return { ...item, plazaTags:tags, plazaReading:reading };
}

export function plazaTagOptions(catalog, category) {
  const visible = new Set(catalog.filter(item=>!category || item.category===category).flatMap(item=>item.plazaTags));
  return Object.fromEntries(Object.keys(definitions).filter(id=>visible.has(id)).map(id=>[id,tagText(id)]));
}

export function readPlazaFilters(params, catalog) {
  const get=(name,options)=>Object.hasOwn(options,params.get(name)) ? params.get(name) : '';
  const category = get('category',categories);
  const readMany=(name,options)=>facetValues(params.get(name)).filter(id=>Object.hasOwn(options,id)).join(',');
  return {
    query:(params.get('query')??'').slice(0,120), category,
    tag:readMany('tag',plazaTagOptions(catalog,category)),reading:readMany('reading',readingForms),
    sort:get('sort',plazaSorts),
    format:get('format',legacyFormats),
  };
}

export function matchPlaza(catalog,filters) {
  const terms=String(filters.query??'').trim().split(/\s+/u).map(clean).filter(Boolean);
  const tags=facetValues(filters.tag);
  const forms=facetValues(filters.reading);
  return catalog.filter(item=>{
    if (filters.category && item.category!==filters.category || filters.format && item.format!==filters.format) return false;
    if (tags.length && !tags.some(id=>item.plazaTags.includes(id))) return false;
    if (forms.length && !forms.some(id=>item.plazaReading.includes(id))) return false;
    const branches=eligibleBranches(item);
    if (!branches.length) return false;
    if (!terms.length) return true;
    const searchable=[item.title,item.premise,categories[item.category],...(item.aliases??[]),...(item.topics??[]),
      ...item.plazaTags.map(tagText),
      ...branches.flatMap(branch=>[branch.name,...(branch.answers??branch.narrators??[])
        .flatMap(person=>[person.title,person.author,person.summary,person.badge])]),
    ].map(clean).join('｜');
    return terms.every(term=>queryAliases.has(term) ? item.plazaTags.includes(queryAliases.get(term)) : searchable.includes(term));
  });
}

export function plazaSearchPriority(item, query) {
  const title = clean(item.title);
  const terms = String(query??'').trim().split(/\s+/u).map(clean).filter(Boolean);
  return terms.reduce((score,term)=>{
    if (title.includes(term)) return score+2;
    const label = queryAliases.has(term) ? clean(tagText(queryAliases.get(term))) : '';
    return score + (label && title.includes(label) ? 1 : 0);
  },0);
}

export function activePlazaFilters(filters,catalog) {
  const active=[];
  for (const [name,options] of Object.entries({
    category:categories,tag:plazaTagOptions(catalog,filters.category),reading:readingForms,
    format:legacyFormats,
  })) for (const id of facetValues(filters[name])) {
    if (options[id]) active.push({name,id,label:options[id]});
  }
  return active;
}
