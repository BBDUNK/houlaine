const undergradChoices = new Set([
  'graduate-or-work','grad-four-paths','work-vs-postgrad-retry','study-domestic-vs-abroad',
  'source-639345718','source-1902381825055237675','college-major','univ-major-transfer','edition-change-major',
]);
const mastersChoices = new Set(['univ-phd-vs-work','edition-postgrad-next','source-661361999']);

const masters = /(?:开始|继续|入学后|回到学校)[^。；]{0,8}(?:读研|读硕士)|(?:考上|考取|考入|被录取为|入读|入学攻读)[^。；]{0,16}(?:研究生|硕士|专硕|学硕)|(?:考研|保研)(?:成功|上岸|继续深造)|保研进入|(?:最终|最后)去[^。；]{0,16}(?:专硕|学硕|硕士)|硕士(?:期间|在读|毕业|阶段|第一年)|读研了|(?<!调|科|考)研[一二三][上下]?[学年期]*|读研(?:期间|那几年)|到了研究生阶段|读完硕士|研究生毕业|研究生阶段/u;
const doctoral = /攻读博士|开始读博|已(?:经)?读博|读博期间|读博时|博士阶段|博士(?:在读|毕业|后|论文|学位)|(?<!考|读)博后|读完博士|博[一二三四五六七八九十1-9][上下]?[学年期]*/u;
const doctoralCompletion = /博士毕业|读完博士|博士后|博后结束|拿到[^。；]{0,12}博士学位|完成[^。；]{0,6}博士论文|(?:通过|完成)[^。；]{0,9}博士答辩/u;
const finalReview = /盲审[^。；]{0,12}(?:过关|通过|合格)|通过[^。；]{0,9}答辩|(?:提交|交出|交完)[^。；]{0,8}毕业论文/u;
const thesisProgress = /论文[^。；]{0,24}(?:有了着落|敲定|完成|交稿|写完|过了)|(?:交出|提交|完成|定下)[^。；]{0,16}论文|通过[^。；]{0,10}硕士答辩/u;
const studyReflection = /回顾读研(?:体验|经历)|回看.{0,8}(?:读研|硕士)|读研那几年|硕士这几年|读完硕士|研究生毕业|硕士毕业/u;
const faculty = /留在高校学术轨道|科研与教学并行|留校(?:从教|任教|工作)|(?:在|到|进|入职)[^。；]{0,8}(?:高校|大学)(?:任教|做教职|搞科研|当老师)|拿到长聘|晋升副教授|成为[^。；]{0,4}教授/u;
const establishedWork = /毕业(?:后|之后)[^。；]{0,12}(?:已(?:经)?工作|进入职场|从事|开始工作|入职|工作了)|回国[^。；]{0,9}(?:进入职场|入职)|拿到[^。；]{0,12}录用[^。；]{0,10}(?:进了|入职)|已经[^。；]{0,4}(?:入职|在新岗位工作)|任教并转正/u;
const lostOpening = /(?:工作|岗位|录用|offer)[^。；]{0,24}(?:取消|黄了|泡汤|被撤)|(?:取消|撤回)[^。；]{0,12}(?:工作|岗位|录用|offer)/iu;
const unrelatedSpeaker = /^(?:身边|同学|有人|同事|家人|朋友|另一位|另一半|师兄|师姐|师弟|案例|文中|文章|帖子|关于|作者观察到|作者建议|他举例|她举例)/u;
const conditional = /(?:如果|假如|假设|考虑要不要|要不要|打算|尚未|还没有|没打算|没有|放弃|不想)[^。；]{0,12}$/u;

function firsthandMatch(excerpt, pattern) {
  // Stop when the author switches to a peer's story.
  const text = excerpt.text.split(/[，,:：](?=\s*(?:身边|有人|其他同学|同事|另一半))/u)[0];
  const match = text.match(pattern);
  return match && !conditional.test(text.slice(0,match.index));
}

export function educationProgress(evidence, ending) {
  const own = evidence.filter(excerpt => !excerpt.combined && !unrelatedSpeaker.test(excerpt.text));
  const recent = own.filter(excerpt => ending.includes(excerpt.text));
  const find = (pattern, passages = own) => passages.findLast(excerpt => firsthandMatch(excerpt,pattern));
  const milestone = find(thesisProgress,recent) ?? find(studyReflection,recent);
  const master = find(masters) ?? (milestone && find(/专业硕士|专硕|学硕|硕士/u));
  const phd = find(doctoral);
  const inFaculty = find(faculty);
  const employed = find(establishedWork, recent);
  const phdExit = find(doctoralCompletion) ?? (phd && find(finalReview,recent));

  if (inFaculty) return {stage:phd ? 'postPhdWork' : 'faculty', excerpt:inFaculty, master};
  if (phdExit && employed) return {stage:'postPhdWork', excerpt:employed};
  if (phdExit) return {stage:'phdExit', excerpt:phdExit, lostOpening:find(lostOpening)};
  if (phd) return {stage:'phd', excerpt:phd};
  if (master && employed) return {stage:'postgradWork', excerpt:employed};
  if (master) return {stage:milestone ? 'mastersExit' : 'masters', excerpt:milestone ?? master};
  return null;
}

export function followsEducation(progress, id, branch) {
  if (!progress) return true;
  if (undergradChoices.has(id)) return false;
  if (!mastersChoices.has(id)) return true;
  if (progress.stage === 'faculty') return id === 'univ-phd-vs-work' && branch === 'master-work';
  if (progress.stage === 'mastersExit') return id !== 'source-661361999';
  return progress.stage === 'masters';
}

const mastersExitQuestions = [
  {id:'univ-phd-vs-work',reason:'可以接着比较其他硕士毕业后直接读博、先工作再考博和直接就业的经历。'},
  {id:'edition-postgrad-next',insteadOf:'univ-phd-vs-work',reason:'可以接着看硕士毕业时，其他人如何在继续读博和就业之间选择。'},
];

export function educationContinuations(progress) {
  if (!progress) return [];
  const {stage,excerpt} = progress;
  const compose = (entries, basis = excerpt) => entries.map(entry => ({
    ...entry, reason:basis.label+'「'+basis.text+'」 '+entry.reason,
  }));

  if (stage === 'masters' || stage === 'mastersExit') {
    const next = compose(mastersExitQuestions);
    if (stage === 'masters') next.push(...compose([
      {id:'source-661361999',reason:'也可以看看读研期间如何安排实习，并提前为就业准备。'},
    ]));
    return next;
  }

  if (stage === 'faculty' && progress.master) return compose([
    {id:'univ-phd-vs-work',branch:'master-work',title:'硕士毕业直接就业，后来工作怎样了？',reason:'这位答主后来留在高校做科研和教学。可以对照其他研究生毕业后直接就业的经历。'},
  ]);

  if (stage === 'phdExit') {
    const next = compose([
      {id:'source-2047789930378683464',title:'博士之后找工作，怎么把研究经历讲成岗位需要的能力？',reason:'博士论文进入收尾或学位完成后，可以接着看求职时怎样把已有的专业经验和项目成果讲清楚。'},
      {id:'career-freelance-entrepreneur',branch:'solo-indie',title:'把专业积累做成自己的产品，怎样先验证需求？',reason:'如果也想比较创业，可以看看其他人怎样把专业能力做成产品并小规模验证需求。'},
    ]);
    if (progress.lostOpening) next.unshift(...compose([
      {id:'edition-career-gap',title:'原先谈妥的工作没能入职，怎样重新找工作？',reason:'原本的工作安排中断后，可以看看别人怎样重排求职节奏、重新获得面试机会。'},
    ],progress.lostOpening));
    return next;
  }
  return [];
}
