// Each group contains questions that can illuminate the same concrete situation.
// A question's membership narrows the search; the selected answer must still mention the situation.
const relatedTopics = [
  {
    questions: ['childhood-three-roots','childhood-geography','school-boarding','edition-school-housing'],
    evidence: /留守|乡村学校|村小|乡镇学校|寄宿|走读|寄住|住校|转学|随迁|舍友|从县城搬到|幼儿园到小学|更远的学校|上学.{0,5}离家/u,
    focus: '上学地点、离家距离和住宿方式怎样改变日常',
  },
  {
    questions: ['childhood-three-roots','childhood-siblings-compare','source-395483790','source-2086356527091400917','source-614409286','edition-parent-care'],
    evidence: /独生子女|独生女|兄弟姐妹|多孩|手足|姐姐也愿意|亲戚互相照看|照顾父母|照护|陪诊|父母生病|父母老了|住院|养老/u,
    focus: '不同家庭成员怎样分担陪伴和照看的责任',
  },
  {
    questions: ['childhood-hobby-vs-free','edition-drawing','sample-adult-study','edition-adult-english'],
    evidence: /兴趣班|自己练|自学|学了几年|补习班|培训班|学游泳|篮球课|学奥数|英语课|语法点|听课学|学琴|画画|笔刷|素描|每天练|学新东西/u,
    focus: '自己想学和由别人安排学习时，哪些练习更容易持续',
  },
  {
    questions: ['vocational-school','edition-school-options','associate-next','work-before-college'],
    evidence: /职高|中职|职校|中专|单招|对口升学|五年一贯|职教高考|升本|继续补学历|毕业找工作|专科|大专/u,
    focus: '选择职业教育后，怎样在继续升学和先工作之间比较',
  },
  {
    questions: ['school-arts-vs-science','school-olympiad-vs-gaokao','repeat-or-enroll','college-major','univ-major-transfer','edition-change-major'],
    evidence: /选科|文理分科|竞赛|保送|复读|志愿|录取|调剂|转专业|跨专业|想读的专业/u,
    focus: '选科、竞赛和录取结果怎样影响大学专业的选择',
  },
  {
    questions: ['graduate-or-work','grad-four-paths','work-vs-postgrad-retry','source-639345718','source-1902381825055237675','source-661361999'],
    evidence: /跨考|考研|研究生录取|校招|先就业|毕业后先工作|实习|找工作/u,
    focus: '别人怎样在考研、实习和就业之间做选择',
  },
  {
    questions: ['study-domestic-vs-abroad','univ-major-transfer','sample-adult-study','edition-adult-english'],
    evidence: /歌德|语言学习|从零开始学英语|考语言|新概念英语|下班.{0,5}学|自学路线|备考时间/u,
    focus: '已有学业或工作时，怎样留出持续练习和提高语言的时间',
  },
  {
    questions: ['study-domestic-vs-abroad','career-foreign-vs-bigtech-startup','post-cubicle-three'],
    evidence: /进了一家外企|拿到.{0,10}外企.{0,4}录用|离开大厂|转到外企|回国.{0,10}职场|重新适应.{0,5}工作/u,
    focus: '入职后的工作节奏和沟通习惯，怎样随公司环境改变',
  },
  {
    questions: ['grad-four-paths','univ-phd-vs-work','career-change','edition-career-pivot','source-2047789930378683464','public-or-company'],
    evidence: /放下了继续留在学术圈|学术训练和产业岗位|专业技能已经不那么熟|从科研转|读博后转行|高校转行|进体制几年|用专业技能找工作/u,
    focus: '已有研究或专业经验时，怎样把它带到下一份工作',
  },
  {
    questions: ['career-change','pivot-vs-stay-deep','edition-career-pivot','source-2047789930378683464','source-p-2068982357999277885','midlife-reset'],
    evidence: /换方向|跨行业|跨领域|转行|跳槽|留在原(?:行|公司)|技术栈|转岗|换了两家公司|原行业/u,
    focus: '既有经验在原行业和新岗位分别能用到哪里',
  },
  {
    questions: ['career-break','edition-career-gap','source-2042260787004176323','source-2092589652817532360','later-35-layoff-paths'],
    evidence: /裸辞|空窗|空档|待业|被裁|失业|重新找工作|降薪|离职后|辞职后|暂停工作|重返职场/u,
    focus: '工作中断后怎样安排过渡，以及什么时候开始找下一份工作',
  },
  {
    questions: ['career-freelance-entrepreneur','freelance-or-employment','edition-freelance-midlife','post-cubicle-three','public-or-company'],
    evidence: /自由职业|接单|独立接活|客户|开(?:了.{0,4})?店|开工作室|工作室|小生意|创业|订阅收入|付费用户|不固定的收入/u,
    focus: '从受雇转到自己找客户后，怎样判断收入和投入能不能持续',
  },
  {
    questions: ['career-foreign-vs-bigtech-startup','first-job-company','bigtech-vs-civil-service','public-or-company','post-cubicle-three'],
    evidence: /外企|大厂|创业公司|小公司|小团队|大组织|国企|乡镇基层|辞职去了企业|事业单位|体制内|公务员|部门分工|工时|弹性上班|连轴加班/u,
    focus: '不同工作环境里的职责、节奏和稳定性',
  },
  {
    questions: ['retirement-paths','later-fire-vs-return-work','post-cubicle-three'],
    evidence: /返聘|退休|不再上班|重新上班|养老金|老年大学|不打卡|FIRE/iu,
    focus: '离开固定工作之后怎样安排时间，又怎样判断要不要回去工作',
  },
  {
    questions: ['city-choice','city-three-tiers','home-or-metropolis','city-tier1-vs-newtier1-county','edition-county-return','network:shenzhen','source-2031838118991618946','source-626815849','source-p-2009729331740571124'],
    evidence: /搬到|迁居|移居|举家搬|回到距离家乡|离开深圳|回(?:到|了)?老家|返乡|回县城|留在县城|换城市|跨城跳槽|外地工作|离家近|回乡|外地生活/u,
    focus: '换城市以后怎样权衡工作机会、生活成本和离家距离',
  },
  {
    questions: ['city-buy-vs-rent-mortgage','city-three-tiers','solo-or-roommates','sample-rent-inspect','source-12733180158'],
    evidence: /房贷|首付|月供|涨租|添置.{0,6}房|两地置业|老家的空房|房东|租房|合租|看房|租住|租金/u,
    focus: '住房安排对每月开销和生活稳定性的影响',
  },
  {
    questions: ['solo-or-roommates','roommate-friends','edition-solo-living','source-21226201','source-p-588149764','source-2013415968316081805','source-12733180158','source-2108517710493640272','source-2103810356409911027','rel-next-cohabitation'],
    evidence: /合租|合住|租房|独居|一个人住|室友|独住|厨房|公共空间|共用|家务|洗碗|隐私/u,
    focus: '住下来以后怎样处理独处、安全和公共空间',
  },
  {
    questions: ['sample-rent-inspect','sample-bedroom','source-2110691897027072243','source-2104893690330330416','source-14090392468','source-2105450460442375642','source-2069405507849282109','source-p-2107967529813660921'],
    evidence: /隔音|噪声|噪音|墙壁|门缝|窗户|临街|漏水|发霉|渗水|返潮|潮湿|采光/u,
    focus: '看房和入住后怎样判断房屋问题，还有哪些办法可以处理',
  },
  {
    questions: ['sample-commute-transit','sample-commute-bike','source-2051273350375274448','source-646909951','source-p-2088557418854850828','source-2064231032883247081','source-2050460283018142495','source-1976248189435803145','sample-cycling-gear'],
    evidence: /通勤|换乘|地铁|跨城|班次|骑行|自行车|骑车|机动车|电动车/u,
    focus: '怎样选一种时间、成本和风险都能接受的通勤方式',
  },
  {
    questions: ['high-school-love','long-distance-relationship','edition-distance-love','rel-next-distance','rel-next-disagreement','rel-next-moving','rel-next-breakup','rel-next-try-again'],
    evidence: /异地|两地|远距离|见面|搬到.{0,8}城市|分手|复合|等消息|视频通话|回消息|冷战/u,
    focus: '距离或沟通方式变化以后，两个人怎样判断关系能不能继续',
  },
  {
    questions: ['rel-next-starting','rel-next-first-meet','rel-next-boundaries','rel-next-everyday','thirty-relationship-three','single-or-marriage','rel-single-vs-marriage-30s','rel-next-marriage'],
    evidence: /喜欢的人|表白|暗恋|约会|见面|确定关系|恋爱|婚后|结婚|不婚|单身|独身|伴侣/u,
    focus: '从认识对方到长期相处，两个人怎样把握节奏和空间',
  },
  {
    questions: ['single-or-marriage','edition-solo-living','rel-next-rebuild'],
    evidence: /久了.{0,6}独居|长期独居|长期独处|一个人承受|生病没人照应|重新安排自己的生活/u,
    focus: '一个人生活后，怎样建立生活节奏和能互相照应的关系',
  },
  {
    questions: ['family-care','rel-dink-vs-children','rel-next-children','rel-next-shared-money'],
    evidence: /照顾孩子|为孩子请假|孩子学费|养育影响|要不要成为母亲|只生一个|再要孩子|子女照顾/u,
    focus: '照料、工作和家庭开销之间有哪些需要一起讨论的现实',
  },
  {
    questions: ['rel-next-cohabitation','rel-next-everyday','rel-next-shared-money','rel-next-family','rel-next-boundaries','family-care'],
    evidence: /婚后|同居|搬到一起|一起生活|夫妻|两个人.{0,5}一起|婆媳|父母干涉|一起花钱|家务|分担/u,
    focus: '住到一起或成家后，怎样商量边界、开支和分工',
  },
  {
    questions: ['family-care','source-2066779053881930319','source-2094440911790985403','source-2078430947683447836'],
    evidence: /幼儿园|新小班|入园|接送|带娃|照顾孩子|育儿|分离焦虑|上学哭|全职妈妈/u,
    focus: '照看孩子的时间和责任怎样随着上学和家长上班变化',
  },
  {
    questions: ['sample-rent-inspect','sample-lighting','sample-bedroom','sample-rent-gear'],
    evidence: /出租屋|出租房|不动硬装|光线|台灯|照明|智能灯|采光|卧室|插座/u,
    focus: '租下来以后，怎样在不改硬装的情况下改善日常使用',
  },
  {
    questions: ['edition-cat-life','sample-home-pet-clean','sample-air-purifier','source-661046665','source-630690603','source-2053192271688885659'],
    evidence: /养猫|猫毛|猫咪|猫砂|流浪猫|猫粮|猫会把|养了.{0,3}猫|喂猫|领养/u,
    focus: '从领养到长期照料，怎样安排家务和每月支出',
  },
  {
    questions: ['edition-home-cooking','sample-cook-kit','sample-rent-gear','sample-budget'],
    evidence: /下厨|做饭|坚持烧了|在家吃|电饭(?:锅|煲)|炒锅|电煮锅|厨具|买菜|生活开支|日常开销|记账|预算/u,
    focus: '家里几项常用开销和设备，怎样按实际生活频率取舍',
  },
  {
    questions: ['edition-balcony-growing','sample-balcony'],
    evidence: /阳台|盆栽|育苗|营养液|水培|种菜|种花|光照|播种/u,
    focus: '在阳台面积和光照有限时，怎样试出能持续打理的种植方式',
  },
  {
    questions: ['sample-phone-transfer','sample-photo-backup','sample-storage','sample-electronics-reuse','source-1991105170180950009','source-2015748056121890401','source-p-2081335824705234846','source-p-2091891801598777325','source-p-2085365134000767179','source-p-2084288107009123948','source-2062624593932543847'],
    evidence: /换机|换手机|照片|相册|备份|恢复|迁移|网盘|硬盘|原图|NAS/iu,
    focus: '设备更换和储存空间变化时，怎样让资料留得住、找得回',
  },
  {
    questions: ['sample-used-phone','sample-battery','sample-refurbished-computer','sample-consumer-warranty','source-p-2064520214360880027','source-p-2085462886441293534','source-p-2025643192985364216','source-p-2099096120429392934'],
    evidence: /验机|序列号|激活锁|电池健康|电芯|保修|售后|退换|开箱录像|录制视频|翻新|二手/u,
    focus: '收到设备后怎样核对实物、保留交接证据和处理售后',
  },
  {
    questions: ['sample-repair','sample-rent-gear','source-p-2072339232727815110','source-p-2041933070811542680','source-p-2107540856374929006','sample-consumer-warranty'],
    evidence: /家电|电器|空调|冰箱|洗衣机|维修|保修|售后|二手|报价/u,
    focus: '旧家电遇到购买、维修或换新的选择时，怎样核对成本和售后',
  },
  {
    questions: ['sample-vacuum','sample-home-pet-clean','sample-air-purifier','source-2065759848747348855','source-531333891','source-491205550'],
    evidence: /洗地机|扫地机|滤芯|吸尘器|洗烘|洗衣机|除毛|猫毛|浮毛|烘干|干衣机/u,
    focus: '家务设备怎样减少实际清理和维护的时间',
  },
  {
    questions: ['sample-camera-kit','sample-audio-kit','sample-edit-video','sample-creative-storage','sample-workspace','source-p-2111811398498108789','source-p-2063205877549736648','source-27989246','source-p-2094830434966419416','source-1969537284803105374','source-p-2097438133994386648'],
    evidence: /相机|拍摄|录音|收音|领夹麦|降噪|素材|时间线|归档|剪片|剪辑|视频|镜头/u,
    focus: '从拍摄到出片时怎样安排镜头、录音和素材',
  },
  {
    questions: ['source-p-2095821368378105960','source-p-2099096120429392934','source-p-2099082833704785111','source-p-2095138716406892267','sample-camera-kit'],
    evidence: /相机|机身|快门数|镜头|开箱|验机|卖家/u,
    focus: '怎样核对二手相机的机身状态、镜头和验货流程',
  },
  {
    questions: ['edition-first-hike','source-1976406585547957715','source-1915314668878135757','source-2019376965262558188','sample-travel-pack'],
    evidence: /徒步|露营|爬升|天黑前返回|出发后适时补水|装备|营地|帐篷|睡袋|爬山|天气|背包/u,
    focus: '第一次户外出行怎样根据路线和天气选装备',
  },
  {
    questions: ['sample-travel-plan','sample-travel-pack','source-19641816','source-1955587812318512499','source-2058068759005471035'],
    evidence: /独自|独行|旅行|行李|背包|打包|攻略|行程|次日|旅馆|酒店/u,
    focus: '实际出门时怎样调整行程、住处和打包方式',
  },
  {
    questions: ['sample-museum','sample-volunteer','edition-community-volunteer'],
    evidence: /博物馆|志愿者|志愿服务|讲解|展签|展柜|展厅|策展|轮班/u,
    focus: '怎样从参观者的视角继续了解场馆讲解和志愿工作',
  },
  {
    questions: ['source-2042028142475437526','source-11522195916','source-1542387860','sample-repair'],
    evidence: /路由器|断线|掉线|网线|恢复出厂|保修|返修|电源故障/u,
    focus: '家里断网后怎样排查问题，什么时候考虑送修或更换',
  },
  {
    questions: ['sample-reading-habit','sample-eye-comfort','sample-adult-study','source-p-648303441','source-6129520200','source-655280880'],
    evidence: /读书|阅读|自习|图书馆|电子书|读写|学习习惯|下班后|备考|书桌|写作/u,
    focus: '怎样用能坚持的时间安排和环境保持学习或阅读',
  },
];

// These destinations are narrower than their topic group. Require their actual subject in the passage.
const subjectRequired = {
  'associate-next': /专科|大专|高职|升本|对口升学|单招/u,
  'work-before-college': /高中|中职|职高|中专|技能|手艺|补学历/u,
  'school-arts-vs-science': /选科|改科|分科|文科|理科|文理|选物理|选化学|选考/u,
  'school-olympiad-vs-gaokao': /奥赛|竞赛|联赛|保送|集训/u,
  'repeat-or-enroll': /复读|再考|高考失利|高考发挥/u,
  'univ-major-transfer': /专业|调剂|换方向/u,
  'edition-change-major': /专业|调剂|换方向/u,
  'high-school-love': /高中|中学|高考前|早恋/u,
  'rel-next-starting': /表白|暗恋|喜欢的人|喜欢和追求|告白|还没开口/u,
  'rel-next-first-meet': /第一次见面|约会|第一次认识|网友见面/u,
  'rel-next-moving': /同城|搬到|搬去|换城市|结束异地/u,
  'rel-next-breakup': /分手|分开|分离|关系结束|断联/u,
  'rel-next-try-again': /复合|重新在一起|分手后还想|分开后还想/u,
  'rel-next-family': /父母|婆婆|岳父母|公婆|双方家长|婆媳/u,
  'source-2066779053881930319': /幼儿园|入园|新小班|分离焦虑/u,
  'source-2094440911790985403': /幼儿园|入园|新小班|分离焦虑/u,
  'source-2078430947683447836': /幼儿园|入园|新小班|分离焦虑/u,
  'sample-used-phone': /手机|iPhone|序列号|激活锁|翻新|开箱记录/iu,
  'sample-battery': /手机|iPhone|电芯|电池健康|换电池/iu,
  'sample-eye-comfort': /屏幕|电子书|阅读器|平板|墨水屏/u,
};

const vagueEditorial = /原文(?:没有|未|不曾)|材料(?:没有|未|只覆盖)|没有(?:证实|展开|呈现|讲到)|帖子.{0,5}没有/u;
const movedBeyondCollege = /进入职场|已经工作|工作了d+年|工作了[一二三四五六七八九十]+年|拿到长聘|留在高校|已经研究生毕业/u;
const collegeDecision = new Set(['graduate-or-work','grad-four-paths','work-vs-postgrad-retry']);

export function relatedReading(item, evidence, candidates, ending, keywords) {
  const matches = [];
  for (const group of relatedTopics) {
    if (!group.questions.includes(item.id)) continue;
    const passages = evidence.filter(excerpt => !excerpt.combined && !vagueEditorial.test(excerpt.text) && group.evidence.test(excerpt.text));
    for (const id of group.questions) {
      const target = candidates.get(id);
      if (!target || (collegeDecision.has(id) && movedBeyondCollege.test(ending))) continue;
      const terms = keywords(target.title);
      for (const excerpt of passages) {
        if (subjectRequired[id] && !subjectRequired[id].test(excerpt.text)) continue;
        const overlap = [...terms].filter(term => excerpt.text.includes(term)).reduce((count, term) => count + Math.min(term.length, 4), 0);
        const score = overlap + (ending.includes(excerpt.text) ? 4 : 0) + (excerpt.label.includes('摘录') ? 2 : 0);
        matches.push({ id, excerpt, score, decision: group.focus, related: true });
      }
    }
  }
  return matches.sort((a,b) => b.score - a.score || b.excerpt.index - a.excerpt.index);
}
