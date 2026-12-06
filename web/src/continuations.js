import { galaxyPlanets } from './galaxy.js';
import { branchLink, parseHash, readingLink } from './router.js';

// Offline analysis of the checked-in stories. Keep keywords traceable to the
// displayed text and point every recommendation to a different Zhihu account.
export const continuationProfiles = {
  'grad-four-paths/canxue-pdd': {
    keywords: ['互联网大厂', '竞业限制', '德资外企', '苏南公务员'],
    outcome: '在互联网大厂工作两年后，他去了德资外企，最后考上苏南公务员。',
    next: [
      ['later-35-layoff-paths/2097459524118525038', '从结尾接着看', '考上公务员后，怎样适应体制内的新节奏？', '同样考上苏南公务员，Jazzy 写下了企业老员工在新岗位从头学起的经历。'],
      ['post-cubicle-three/axiu-foreign', '展开外企这条路', '从大厂跳到外企，生活节奏会变多少？', '拓跋阿秀也从大厂去了德企，写了换工作后真实的一天。'],
      ['bigtech-vs-civil-service/lara-bigtech', '展开大厂这条路', '如果在大厂多留几年，后来会怎样？', 'lara 在大厂待了八年，也备过考。离开时，他又有了新的选择。'],
    ],
  },
  'grad-four-paths/jiuyao-sz': {
    keywords: ['深圳', '南山房租', '十站地铁', '跳槽反而降薪'],
    outcome: '在深圳做开发三年后，他看到房租、通勤和涨薪空间怎样影响毕业后的生活。',
    next: [
      ['city-choice/rex', '从结尾接着看', '在深圳工作几年后，留下还是回老家？', '九曜写到在深圳租房通勤，Rex 则写到了工作多年、有了孩子后重新考虑去留。'],
    ],
  },
  'college-major/xiao-qiumu': {
    keywords: ['换了专业', '换了行业'],
    outcome: '他先换了专业，又换了行业，十多年后仍愿意重做最早的选择。',
    next: [
      ['pivot-vs-stay-deep/duoduo-pivot', '从结尾接着看', '已经工作几年，再换一条职业路线会经历什么？', '多多从室内设计改做运营，记录了重新学习和收入过渡的过程。'],
    ],
  },
  'work-vs-postgrad-retry/link-cqu': {
    keywords: ['本科生在社会上摸爬滚打三年', '去外企', '回老家考公'],
    outcome: '本科毕业直接工作后，他选择回乡。一起入职的同事则各自去了外企、大厂和体制内。',
    next: [
      ['grad-four-paths/canxue-pdd', '展开同事走过的方向', '本科直接就业的人，后来怎么从大厂走到外企和公务员？', '残雪饮冰把这三个方向都走过一遍，留下了具体的选择时点。'],
      ['home-or-metropolis/87476878', '从结尾接着看', '带着大城市的工作经验回乡，三年后过得怎样？', '佩里朴更新了回乡后基层岗位的日常，以及什么时候开始安定下来。'],
    ],
  },
  'childhood-three-roots/hongya-sibling': {
    keywords: ['孩子出生', '一岁幼童', '护工'],
    outcome: '成家有孩子后，家人又突然病重，一家人同时面对工作、育儿和照护。',
    next: [
      ['family-care/comment-back-to-work', '展开育儿这条线', '孩子还小时，暂停工作之后怎样重新回职场？', '另一位读者写下了全职带两个孩子，以及等孩子入园后准备复工的经历。'],
    ],
  },
  'later-35-layoff-paths/2097459524118525038': {
    keywords: ['中年以新人身份', '细碎基础活', '归零学习'],
    outcome: '在企业干了十四年后，他考上公务员，从新岗位的基础工作重新开始。',
    next: [
      ['public-or-company/2014703825529881085', '从结尾接着看', '稳定下来后，基层工作的日常是什么样？', '这位答主把基层工作写到了汇报修改、走访和日常成就感。'],
      ['public-or-company/2040017765294142774', '展开另一条路', '在体制内工作十多年，还会选择回企业吗？', '长安枕月人从体制内走向企业，写下了反方向的职业转折。'],
    ],
  },
  'post-cubicle-three/axiu-foreign': {
    keywords: ['跳槽', '德国外企', '工作与生活的边界'],
    outcome: '离开大厂后，他去了德国外企，重新有了可以安排的下班时间。',
    next: [
      ['career-foreign-vs-bigtech-startup/2083195547431838438', '展望下一阶段', '在外企工作到四十岁，下一步有哪些走法？', '这篇回答把外企职场拉长到四十岁以后，记录了同事们如何面对去留。'],
    ],
  },
  'career-foreign-vs-bigtech-startup/2083195547431838438': {
    keywords: ['裁员大礼包', '自寻出路'],
    outcome: '这篇回答记录了不同外企从业者的去留，有人继续留任，也有人另寻出路。',
    next: [
      ['midlife-reset/3171686572', '展望下一阶段', '快四十岁时遇到裁员，怎样重新找到工作？', 'Sean Ye 写了自己被裁后求职五个半月、最终拿到另一家外企录用通知的过程。'],
    ],
  },
  'bigtech-vs-civil-service/lara-bigtech': {
    keywords: ['大厂一干就是八年', '广东省考', '低欲望退休状态'],
    outcome: '在大厂工作八年后，他拿到离职赔偿，开始考虑靠积蓄提前退休。',
    next: [
      ['later-fire-vs-return-work/1985648845552644997', '从结尾接着看', '靠积蓄提前退休之后，日常会变成什么样？', '井开提供了低成本退休后的实际开销和生活体验。'],
      ['later-fire-vs-return-work/18093162698', '展开另一条路', '提前退休的人，后来为什么又回去上班？', '这篇报道记录了重返职场的人如何重新衡量生活秩序和抗风险能力。'],
    ],
  },
  'midlife-reset/3171686572': {
    keywords: ['被裁', '照顾孩子', '外企的录用通知'],
    outcome: '快四十岁时被裁，一边照顾孩子一边求职，五个半月后拿到外企录用通知。',
    next: [
      ['family-care/111714372330', '展开家庭这条线', '重新上班以后，怎样安排带娃和工作？', '妤妈养育也从照顾孩子走到重新上班，写下了每天怎样重新排时间。'],
    ],
  },
  'midlife-reset/comment-friends-job-leads': {
    keywords: ['失业', '推荐了多个渠道'],
    outcome: '向朋友说明失业后得到了求职线索，后续是否入职没有写到。',
    next: [
      ['later-35-layoff-paths/2042362790405464323', '从结尾接着看', '失业后，怎样一边找工作一边稳住收入？', '另一位创作者写到用熟人介绍的小项目跨过求职空档。'],
    ],
  },
  'career-change/comment-it-training': {
    keywords: ['IT 培训', '在家待了大半年', '找到新的方向'],
    outcome: '从开发转到培训，遇到市场变化后在家待了大半年，后来重新找方向。',
    next: [
      ['midlife-reset/2391580659', '从结尾接着看', '换赛道遇到求职阻力，怎样重新选方向？', '另一位转行者从国企客服去了新媒体运营，写下了怎样找方向和自学。'],
    ],
  },
  'family-care/comment-back-to-work': {
    keywords: ['全职照顾两个孩子', '准备回到职场'],
    outcome: '全职带两个孩子，等到孩子快上幼儿园时，开始准备重新找工作。',
    next: [
      ['midlife-reset/3171686572', '展开重返职场这条线', '一边照顾孩子，一边重新求职，会经历哪些变化？', 'Sean Ye 记录了照顾孩子期间重新求职的过程，提供了另一位亲历者的视角。'],
    ],
  },
  'bigtech-vs-civil-service/quwulanggu': {
    keywords: ['结清了名下贷款', '考公上岸后', '通勤和下班时间'],
    outcome: '还清房贷、留出存款后，他才从大厂换到离家近的体制内岗位。',
    next: [
      ['public-or-company/2014703825529881085', '从结尾接着看', '换到基层岗位后，每天怎么过？', '这位答主记录了写材料、走访和日常成就感，提供了体制内工作的另一个切面。'],
    ],
  },
};

export function continuationEntry(catalog, key) {
  const [id, personId] = key.split('/');
  const item = catalog.find(candidate => candidate.id === id);
  if (!item) return null;
  for (const branch of item.branches) {
    const member = galaxyPlanets(branch).find(candidate => candidate.id === personId);
    if (member) {
      const { person } = member;
      const href = item.format === 'story' ? readingLink(item, branch, person) : branchLink(item, branch.id, '', personId);
      return { item, person, href };
    }
  }
  return null;
}

export function storyContinuation(catalog, id, person, stops) {
  const profile = continuationProfiles[`${id}/${person}`];
  if (!profile) return null;
  const visits = new Set(stops.map(stop => {
    const route = parseHash(stop.href);
    return `${route.id}/${route.person}`;
  }));
  const next = profile.next.flatMap(([key, label, question, reason]) => {
    const destination = continuationEntry(catalog, key);
    if (!destination || visits.has(key)) return [];
    return [{ ...destination, label, question, reason }];
  });
  return { ...profile, next };
}
