import { relatedReading } from './relatedTopics.js';

// Subject and context must occur in the same sentence or two adjacent sentences.
const connections = [
  ['college-major', /高考|分数线|选科|选考|考试成绩|新高考/u, /填报|填哪些学校|志愿|能报的专业|目标专业|招生目录|可报专业/u, '成绩和选科已经确定时，怎样判断志愿里的专业适不适合自己'],
  ['source-2108517710493640272', /合租|室友|同学也住了进来|三个人换了住处/u, /轮流做饭|分担洗碗|帮忙洗碗|一起做饭|共用厨房/u, '合租中怎样商量厨房、清洁和轮值'],
  ['rel-next-distance', /异地相处|两地分居|分居[^。]{0,14}(?:和|与)[^。]{0,8}|分隔两地/u, /回消息|联系|见面|长聊|视频|通话|晚安/u, '相隔两地后怎样约定联系和见面的节奏'],
  ['rel-next-rebuild', /分开的头|分开之后|分开以后|分手|失恋|离婚后/u, /忍不住|流泪|想哭|重新适应|还会想|重新打算|失眠|找回生活/u, '分开后怎样从反复想念回到自己的日常'],
  ['rel-next-shared-money', /伴侣账户|对方账户|伴侣的财务|两个人的财务|一起还钱|夫妻财务/u, /开支|收入|债务|欠下|赌债|风险|还债|还贷|预算/u, '伴侣有债务或收入变动时，怎样谈清共同支出和财务边界'],
  ['family-care', /准备复工|请[^，。]{1,7}帮忙带|父母帮忙带|接送孩子|孩子的接送/u, /孩子|姑妈|上班|工作|试用期|请假/u, '复工时怎样把照看、接送和工作时间排到一起'],
  ['source-2031838118991618946', /南下任教|赴外省上班|去外地上班|换城市工作|去外地任教|在外地入职/u, /离家|工资|收入|签约|当地机会|家人/u, '为工作换城市时，除了收入还要怎样衡量离家和工作机会'],
  ['edition-career-gap', /被辞退|被裁员|裁掉|重新谋职|辞掉工作后|离开上一份工作/u, /投递|面试|找工作|应聘|录用|重新开始找|下一步该去哪|接下来能做什么/u, '离开上一份工作后怎样安排过渡和下一轮求职'],
  ['career-freelance-entrepreneur', /开了自己的工作室|准备一起[^。]{0,4}创业|创业工作室|从零创业|开过店|开奶茶店|开餐饮店/u, /客户|亏了|亏损|成本|赔偿金|积蓄|收入|存款|经营/u, '自己经营时怎样验证需求并判断能承受多少经营成本'],
  ['freelance-or-employment', /没有固定工资|没有稳定收入|收入覆盖不了开支|独立接活|创业失败/u, /回去上班|回去找工作|重新上班|找客户|报价|推广|储蓄|日常开销/u, '自主接活收入不稳定时怎样决定继续还是回到公司'],
  ['later-fire-vs-return-work', /提前退休|低欲望退休|财务独立|FIRE/iu, /赔偿|积蓄|资产|股息|回去上班|减少开支|辞职/u, '拿到一段不工作的选择权后，别人怎样安排开支并考虑回去上班'],
  ['career-foreign-vs-bigtech-startup', /外企|创业公司|大厂|头部公司/u, /准时下班|按点下班|下班.+自由|早十晚六|前司大厂|岗位职责|搭团队和做产品|请假没人盘问|工作与生活的边界/u, '在不同公司待过的人怎样比较工作节奏和职责'],
  ['city-buy-vs-rent-mortgage', /首付|高月供|还贷|背房贷|买下一套房/u, /应急|开销|涨租|工资|现金流|租房|房东|按揭|积蓄/u, '买房和长期租房会怎样改变每个月的现金流'],
  ['sample-commute-transit', /跨省上班|跨城上班|上班通勤|坐到工位|出门到坐在工位/u, /班次|过夜|换乘|交通和住宿|路线|房租|调整住处/u, '通勤长期占用时间时，搬近工作地能省下多少'],
  ['source-2064231032883247081', /骑行|骑车通勤|骑车上下班/u, /临停车辆|摔伤|路段|事故|避让|机动车/u, '长期骑车上班，怎样绕开事故和临停车辆多的路段'],
  ['source-2094440911790985403', /幼儿园|新小班|孩子入园/u, /换洗衣物|园方|入园前|入睡时间|午餐时间|陪同|分离焦虑/u, '孩子入园前，怎样跟老师交接并调整作息'],
  ['sample-bedroom', /卧室|入户门|门缝|楼道谈话|临街房间/u, /声音叫醒|隔音条|噪音|白噪音|隔音|晚上也安静/u, '睡眠受声音影响后，入住的人试过哪些遮挡和隔音办法'],
  ['sample-adult-study', /上班|工作之余|下班|边工作|边上班/u, /晚上看书|通勤时听课|节假日复习|学到生疏|排计划[^。]{0,12}按天学|自考本科|边上班边复习/u, '已经工作的人怎样给自考或备考留出时间'],

  ['source-2095138716406892267', /二手单反|二手微单|二手相机/u, /预算|机身|入门|新手|练手|镜头/u, '选定二手相机后，现场或收货时应该逐项检查哪些部件'],
  ['sample-audio-kit', /领夹麦克风|手机领夹麦|手机麦克风/u, /声音清晰|用户听不清|短视频|手机拍摄|支架|口播|风噪/u, '已经准备拿手机拍视频时，哪些收音场景值得单独加麦克风'],
  ['sample-creative-storage', /音轨|补录|剪片|剪出第一条|录音文件|第一条片/u, /素材|视频|画面|成片|配乐|文件|录音|项目/u, '手里有多份画面和声音后，怎样整理素材并保留有效版本'],
  ['sample-edit-video', /分镜|导入素材|剪辑时|成片|回看音频/u, /画面|内容|字幕|项目|音乐|视频|素材/u, '素材已经拍完或归档后，怎样完成第一次剪辑'],
  ['sample-photo-backup', /全家相册|高清照片|手机上传|照片视频|导出相册/u, /NAS|云盘|硬盘|备份|同步|网盘|容量/u, '照片已经存进某个设备后，怎样留一份独立备份'],
  ['source-2015748056121890401', /备份盘|备份硬盘|磁盘阵列|镜像阵列|全家相册备份|异地备份/u, /硬盘|副本|崩溃|误删|恢复|故障|同步|NAS/u, '备份能不能找得回来，怎样用第二份副本和恢复测试确认'],
  ['sample-electronics-reuse', /旧iPhone|旧 iPhone|旧机|换下来的手机|电池更换后|换完电池/u, /备用|出售|转卖|循环利用|闲置|不再当主力|回收/u, '手机退出主力使用后，怎样比较备用、转卖和回收'],
  ['sample-consumer-warranty', /换电池|官方维修|授权维修|养生壶停止烧水|本地维修/u, /保修期|配件的报价|进灰|后盖没粘牢|返修|维修单|维权/u, '发现售后问题时，维修记录、保修期限和实物检查怎样帮助沟通'],
  ['sample-refurbished-computer', /二手笔记本|二手电脑|二手轻薄本/u, /首台|预算|性价比|更倾向|显卡|学生|处理器/u, '确定把二手电脑纳入预算后，怎样检查锁、电池及保修'],
  ['sample-eye-comfort', /纸质书|Kindle|墨水屏|电子书阅读器/iu, /通勤阅读|晚上读书|阅读习惯|屏幕反光|频繁翻页|读电子书|睡前听读/u, '开始读电子书后，怎样比较阅读器和平板对阅读的影响'],
  ['sample-reading-habit', /电子书阅读器|电子阅读器|墨水屏|电纸书|电子书|社区图书馆/u, /沉浸|笔记|读进去|随身|阅读|每天读|坚持/u, '有了适合的设备或空间以后，怎样把偶尔读书变成日常'],
  ['edition-home-cooking', /独居做饭|一人做饭|一个人做饭|一人份|洗碗机/u, /坚持不下去|清洗|洗碗|煎煮|常用的锅|买菜|厨具/u, '厨具用顺手以后，怎样安排采买和清洗才愿意长期自己做饭'],
  ['sample-cook-kit', /电煮锅|空气炸锅|电饭煲|微波炉|不粘锅/u, /老旧线路|出租房|出租屋|独居|一周做饭|洗碗|简单做饭/u, '出租屋准备开火时，怎样按实际做饭频率选常用厨具'],
  ['sample-home-pet-clean', /猫毛|猫砂|养了两只猫|家里养猫|浮毛/u, /集尘|清洁|滤网|噪声|灰尘|沙发|打扫|档位/u, '有猫的家怎样分别处理落毛、猫砂和日常清洁'],
  ['sample-vacuum', /毛团|吸尘器|扫地机器人|厨房油污|湿垃圾/u, /猫毛|浮毛|养猫|重度污渍|地面杂物|清理|重污/u, '要清理毛发和地面杂物时，扫地机与洗地机分别擅长什么'],
  ['sample-museum', /参观博物馆|博物馆|展品|一个展/u, /清单|事前|串联的路线|一个场景|看展|志愿讲解|策展|器物/u, '以馆藏或某个展为出行重点时，怎样做功课才看得进去'],
  ['sample-volunteer', /场馆|博物馆|游客|展厅/u, /讲解员|志愿讲解|志愿者|馆内秩序|维护秩序|展厅拍摄/u, '熟悉展览以后，也可以看看馆里的志愿者怎样讲解、引导和协作'],
  ['sample-travel-pack', /旅馆|酒店|落地当天|外地住|同一区域/u, /打包|找路|少换|行李|重新收好|背包/u, '独自旅行时怎样打包，才不会把在路上的时间耗在换住处和收拾上'],
  ['source-2062624593932543847', /移动硬盘|机械硬盘|资料归档|视频素材|NAS/iu, /合计容量|制作副本|坏盘|归档|同步|存档|历史素材|素材库/u, '资料量变大后，怎样验证长期存储和定期备份的成本'],
  ['sample-open-source', /GitHub|Git 命令|仓库|公开实现/iu, /候选人实际改过|小修复|合入|改动背景|第一次没通过|找不到一个能跑|第一次提交/u, '能读懂项目之后，怎样选一个小问题并完成第一次提交'],
  ['edition-open-source', /社区仓库|开源的契机|第一个 PR|提交了个人 GitHub|合入仓库/iu, /项目|导师|学生|代码|前端|技术栈|论文/u, '已经有第一个项目或小改动，怎样把这段开源经历继续积累下来'],
  ['childhood-geography', /村小|乡镇学校|县城读书|农村学校|留守儿童|随迁子女/u, /转学|上学|师资|学籍|进城|教学|读书|升学/u, '童年读书的地方怎样影响后来的选择'],
  ['school-boarding', /住校|寄宿|寝室|宿舍/u, /查寝|作息|离家|通学|走读|学校|夜自习|班主任/u, '住校和走读在管理及日常生活上各有什么代价'],
  ['source-395483790', /独生|独生女|独生子女/u, /养老|父母变老|父母生病|住院|异地照护|照顾父母/u, '在外地生活时怎样分担父母养老和就医'],
  ['edition-drawing', /画画|美术|素描|画笔|油画棒|油画颜料/u, /自学|基础|练习|画室|跟着学|兴趣|零基础/u, '普通人没有美术基础也能怎样开始练画'],
  ['sample-workspace', /画板|数位板|画图|绘画|修图/u, /平板|电脑|触控笔|笔刷|绘画软件|图层/u, '怎样对照电脑和平板的绘画及修图使用体验'],
  ['univ-major-transfer', /选科|理科|文科|高中文理/u, /大学专业|可报专业|调剂|大学|跟风|志愿/u, '选科影响能报的专业之后，是否还有转专业或跨考的机会'],
  ['source-1902381825055237675', /车辆工程|自动驾驶|机械工程|嵌入式/u, /转行|实习|跨考|后端|新方向|技术岗位/u, '技术方向不匹配时怎样比较实习与进一步深造'],
  ['sample-campus', /大学|学生|本科|开学/u, /电脑|笔记本|预算|专业需要|配置|便携/u, '大学生按专业用途和预算怎样选电脑'],
  ['edition-freelance-midlife', /中年|三十五岁|35\s*岁|四十岁|40\s*岁/u, /收入|离职|裁员|重新谋生|接单|工作变动|工作机会/u, '中年原岗位发生变化后，其他人怎样重新安排收入'],
  ['edition-parent-care', /父母|长辈|家里老人/u, /挂号|医院|报告|病情|就诊|检查结果|看病|陪诊/u, '陪父母就医时怎样处理实际流程和沟通'],
  ['sample-vacuum', /扫地机|扫地机器人|洗地机|清洁电器/u, /拖地|宠物毛|猫毛|机器维护|地毯|水箱|清洁|滚刷/u, '怎样对比两类清洁设备在实际家庭中的表现'],
  ['sample-bedroom', /卧室|睡觉|夜里|睡眠/u, /噪音|噪声|窗户|隔音|灯光|遮光|临街/u, '入住后怎样再调整卧室的声音和光线'],
  ['sample-museum', /文物|展品|博物馆|展厅/u, /参观|展签|展览|导览|讲解|预约/u, '看展前怎么准备，现场能多看懂哪些细节'],
  ['sample-reading-habit', /阅读器|电子书|纸质书|读书|阅读/u, /读不完|阅读时间|习惯|每天|坚持|碎片时间|容易分心/u, '想坚持读书时有哪些能保留下来的习惯'],
  ['sample-eye-comfort', /电子书|阅读器|墨水屏|平板/u, /眩光|眼睛|反光|发光|疲劳|亮度|纸书/u, '长时间读书时怎样比较阅读器和平板'],
  ['sample-cycling-gear', /自行车|公路车|山地车|车架/u, /二手|买车|刹车|检查|损伤|碳层|磨损/u, '买二手自行车时怎样核对车架和机械磨损'],
  ['edition-first-hike', /徒步|登山|爬山|山路/u, /路线|登山杖|体能|补水|天气|装备|折返/u, '第一次上山怎样定路线及折返条件'],
  ['sample-coffee-kit', /手冲|意式|咖啡机|咖啡豆|磨豆机/u, /清洗|设备|滤杯|磨豆|预算|成本|每天|在家/u, '经常在家做咖啡后哪些器材值得添置'],
  ['sample-budget', /记账|列账|算账|开销清单|消费记录/u, /预算|生活费|每月|支出|现金流|成本|开销/u, '怎样通过长期记账找出真正影响开销的项目'],
  ['source-11522195916', /路由器|无线网|Wi-?Fi/iu, /掉线|断网|重启|信号|丢包|网络不稳/u, '路由器频繁掉线时怎样分步排查'],
  ['source-p-2091891801598777325', /换机|手机迁移|导入|传输/u, /照片|相册|原图|画质|压缩|迁移无误/u, '换机后怎样检查照片还是不是原图'],
  ['source-2092589652817532360', /试用期被辞退|没有收入|失业|被优化|被裁员/u, /睡不着|焦虑|慌张|求职|简历|躺平/u, '遇到短期没有工作时怎样处理求职压力'],

  ['edition-career-gap', /全职带娃|全职妈妈|全职爸爸|育儿空档|带娃那几年|在家带娃|全职之后|全职照顾家庭|在家照顾孩子/u, /重新上班|重返职场|入职|试用期|简历|找工作|上班后/u, '离开工作一段时间后怎样重新准备求职'],
  ['source-2042260787004176323', /重返职场|恢复上班|重新工作|重新入职|换工作|重回职场/u, /收入的十分之一|收入变少|收入下降|降薪|低薪|试用期工资/u, '为了重新上班而接受明显降薪前，有哪些条件值得比较'],
  ['edition-county-return', /回老家|回县城|返回老家|回到家乡/u, /工作|市区|城市|孤单|不适应|留在|熟悉/u, '在大城市生活过后，回县城的节奏和人际关系会怎样改变'],
  ['childhood-three-roots', /村小|村里|乡下|农村小学|留守|进城读书/u, /大城市|父母|家里|童年|转学|后来长大|朋友|故乡/u, '童年在村里度过、后来去了城市的人怎样看待这段经历'],
  ['college-major', /选科|高中理科|文科班|高中文理|高中.*改科/u, /财经|兴趣|想学|填志愿|报专业|大学|后悔/u, '高中阶段的选择后来怎样影响专业和工作'],
  ['edition-postgrad-next', /研究工作|科研|课题组|毕业论文|导师|实验室/u, /硕士|研究生|读博|申博|继续深造|找工作|就业/u, '在科研和就业之间做决定时，怎样判断能否接受科研日常'],
  ['career-change', /从原岗位离开|转到体制外|转入企业|离开体制|去企业|换行|转职/u, /工作|岗位|同事|重新适应|项目|收入|效益/u, '到了另一种组织以后，怎样用上原来积累的经验'],
  ['public-or-company', /考上.{0,8}公务员|考入.{0,8}体制|考到.{0,8}公务员/u, /新节奏|晋升|加班|收入|又回公司|日常|应酬/u, '进了体制之后，其他人怎样衡量留下或走出去'],
  ['edition-adult-english', /英语|英文|不同口音/u, /邮件|会议|沟通|每天写|每天说|工作|重新学|跟不上/u, '工作里真需要用英语时，怎样从实际邮件和口语重新练'],
  ['edition-career-gap', /重新上班|回去以后|再次入职|重返职场/u, /空挡|旅居|旅行|离职|再就业|暂停工作|放下工作|停了一段/u, '工作暂停一段时间之后，别人怎样找回工作节奏'],
  ['sample-budget', /存款|房租|现金流|每月收入|理财收益|存够|储蓄/u, /覆盖开销|控制支出|开销里的大头|覆盖基本开销|提前退休|收入不够|生活开销/u, '怎样用长期账目判断收入能否覆盖生活开销'],
  ['sample-creative-storage', /剪辑|截取片段|剪第一条|剪完|拼接片段|字幕校对/u, /素材|文件|成片|发布|版本|原始片段|画面片段|导出/u, '作品剪完后怎样给原素材和发布版本留一个以后找得到的位置'],
  ['sample-home-pet-clean', /洗地机|扫地机器人|滚刷/u, /毛发缠绕|宠物毛|猫毛|地面残留/u, '针对宠物掉毛，除了选设备还能怎样调整日常清理'],
  ['source-p-2099096120429392934', /退货单据|实物不符|发货时|确认收货|二次换货/u, /截图|照片|拍照|证据|破损|瑕疵|换货/u, '收到设备时怎样从开箱就留下可供核对的记录'],
  ['sample-consumer-warranty', /退款|退货|平台介入|退换/u, /付款记录|订单号|截图|误发|到账|沟通过程|单据/u, '遇到退款争议时，怎样用订单和付款记录说明发生了什么'],
  ['sample-reading-habit', /碎片时间|下班后|每天只抽|先学后玩/u, /学习|练习|读完|看书|阅读|读书|教程/u, '时间零碎时怎样留下一个能坚持的学习或阅读习惯'],
  ['source-655280880', /灯光|阅读灯|遮光|书桌|台灯|屏幕亮度|反光/u, /照明|眼睛疲劳|眩光|亮度|坐姿|工位|打灯|光源/u, '布置学习和工作空间时怎样一起考虑反光和照明'],
  ['edition-school-options', /中考|初中毕业|成绩不够/u, /普高|普通高中|职高|中职|职校|中专|分流/u, '分流时怎样比较普高和中职的后续选择'],
  ['edition-solo-living', /独居|一个人住|单独生活|没和伴侣住/u, /孤独|周末|一个人吃饭|下班|自由|日常|相处/u, '独住一段时间以后，其他人怎样安排自由时间和孤独感'],
  ['rel-next-everyday', /一起生活|在一起多年|恋爱多年|一起住|相处久了/u, /习惯|忙|作息|平淡|日常|一起吃饭|划分/u, '和伴侣相处久了，怎样安排共同日常和各自的空间'],
  ['source-2103810356409911027', /留学|出国|海外租房|外国室友/u, /合租|室友|厨房|公共区域|共同生活/u, '海外合住时怎样约定公共空间'],
  ['source-2095821368378105960', /快门|机械快门|快门数/u, /机身|二手|损耗|使用次数|验机/u, '买二手相机时怎样解读快门数和使用强度'],
  ['sample-rent-gear', /漏水|电器坏|家电坏|旧家电|搅动功能失效/u, /房东|租客|租住|租房|换新|二手店/u, '出租屋里的旧家电坏了，怎样比较修、换新和买二手'],
  ['edition-community-volunteer', /志愿者|志愿活动/u, /志愿服务|报名|面试|培训/u, '志愿服务从报名到实际参加是什么样'],
  ['source-661361999', /跨考|研一|研二|研究生/u, /实习|校招|就业|求职|找工作/u, '读研期间怎样准备实习和就业'],
  ['source-639345718', /跨专业|跨考|换专业|本专业/u, /实习|考研|转行|求职|新方向/u, '换方向时怎样在实习和跨专业读研之间选'],
  ['edition-change-major', /转专业|调剂|换专业/u, /课程|补课|绩点|申请|适应|学分|不喜欢/u, '转到另一个专业后怎样适应课程'],
  ['univ-phd-vs-work', /读博|博士|科研/u, /就业|工作|毕业|入职|课题|导师|不适合|退出/u, '怎样比较科研日常和工作'],
  ['study-domestic-vs-abroad', /留学|出国读研|国外读研|海外读研/u, /学费|硕士|申请|奖学金|语言|研究生/u, '怎样比较国内外读研的条件与成本'],
  ['work-vs-postgrad-retry', /二战|再次考研|脱产备考|考研失利|再考一年/u, /工作|就业|找工作|要不要|复习|备考/u, '再考一次与先工作之间怎样取舍'],
  ['graduate-or-work', /本科毕业|应届毕业|大四|本科最后/u, /读研|考研|就业|入职|找工作|校招/u, '本科毕业时怎样比较就业和深造'],
  ['associate-next', /中职|职高|中专|大专|专科|高职/u, /单招|升本|专升本|继续升学|升学考试|高职高考/u, '怎样在升本和先工作之间选'],
  ['school-arts-vs-science', /普高|高中|高一|高二/u, /选科|分科|文理|物理组合|史地政/u, '高中选科怎样影响后来的学习和专业选择'],
  ['edition-school-housing', /住校|走读|寄宿|宿舍/u, /夜自习|晚自习|同学|通学|学校|作息|熄灯/u, '作息和通学条件怎样影响住校与走读'],
  ['repeat-or-enroll', /高考|志愿|填报|滑档|退档/u, /复读|没考上|重新报考|再考|发挥失常/u, '要不要再用一年重考'],
  ['school-olympiad-vs-gaokao', /奥赛|竞赛|集训/u, /停课|常规高考|保送|训练|备赛/u, '投入竞赛时怎样兼顾常规升学'],
  ['childhood-siblings-compare', /独生子女|独生女|独生子|兄弟姐妹|哥哥|弟弟|姐姐|妹妹/u, /父母|一起长大|童年|偏心|照顾家里|分担/u, '不同手足结构怎样影响家庭责任和成长'],
  ['childhood-hobby-vs-free', /兴趣班|补习班|学琴|少年宫/u, /小时候|童年|父母|练习|逼着|放弃/u, '童年兴趣的选择后来带来了什么'],
  ['edition-career-pivot', /转行|换行业|换赛道|跨行业|跨领域/u, /工作多年|离开原来|经验|面试|找工作|入职|项目|经验迁移/u, '换行业时怎样带走原来积累的经验'],
  ['edition-career-gap', /空窗|空档|间隔年|裸辞|离职后|暂停工作/u, /简历|面试|重新找工作|求职|找工作|再入职|转岗/u, '怎样在工作中断后重新进入求职流程'],
  ['source-2092589652817532360', /空窗|空档|裸辞|失业|被裁/u, /焦虑|压力|休息|过渡|没着落|缓一缓/u, '暂时没有工作时怎样安排开销和情绪'],
  ['source-2042260787004176323', /失业|被裁|找不到工作|待业|空窗/u, /降薪|收入减少|存款|开销|低薪|生活费/u, '怎样在降薪接工作和留出空档之间选'],
  ['career-freelance-entrepreneur', /接单|客户|副业|小生意|独立开发|做生意|开店/u, /收入|创业|全职|试水|亏损|自负盈亏|辞职|店面|合作/u, '怎样验证副业或小生意能不能带来收入'],
  ['freelance-or-employment', /自由职业|接单|个体经营|做自己的项目/u, /回公司|上班|收入波动|稳定|社保|现金流|全职/u, '怎样比较自由接活和重新受雇'],
  ['public-or-company', /公务员|事业单位|体制内|考公上岸|已经上岸/u, /晋升|福利|留在|工作节奏|辞职|市场|收入|想走/u, '已经进入体制后，怎样衡量留下或再换岗位'],
  ['career-foreign-vs-bigtech-startup', /外企|小公司|大厂|创业公司/u, /工作节奏|管理方式|业务方向|裁员|加班文化|加班频繁|晋升/u, '不同公司环境会怎样改变日常节奏'],
  ['later-fire-vs-return-work', /FIRE|提前退休|财务自由|躺平|退休/u, /重返|返聘|现金流|储蓄|不上班|再就业|家庭开支/u, '暂时离开工作后怎样判断要不要再就业'],
  ['source-2031838118991618946', /外地工作|跨城市|跨城跳槽|异地工作|回县城|回老家/u, /工作机会|薪资|家人反对|找工作|待遇|升职|工资/u, '为工作换城市时有哪些条件需要先算清'],
  ['edition-county-return', /县城|老家|返乡|回乡/u, /生活成本|人情|工资|熟人|父母|机会|不适应|习惯/u, '回县城之后怎样适应工作与日常'],
  ['city-buy-vs-rent-mortgage', /买房|房贷|月供|首付/u, /房租|租房|现金流|预算|负担|利率|通勤/u, '怎样比较买房月供和长期租房的负担'],
  ['solo-or-roommates', /独居|合租|室友|一个人住/u, /房租|睡眠|公共空间|卫生|隐私|安全|独处/u, '独住与合租怎样影响预算、边界和日常'],
  ['source-2108517710493640272', /合租|室友|共用/u, /公共区域|公共空间|清洁|卫生|厨房|家务|值日/u, '怎么和室友先约清公共空间的使用规则'],
  ['source-21226201', /独居|一人租房|一个人住|一个人租房/u, /安全|门锁|房东|外地|陌生|夜里|夜间/u, '独自租住时怎样处理生活和安全细节'],
  ['source-2110691897027072243', /租房|看房|卧室|临街|楼道/u, /隔音|噪音|噪声|楼上脚步/u, '怎样在看房时现场判断隔音'],
  ['source-2069405507849282109', /墙壁|墙面|房东|租房|墙角/u, /发霉|渗水|漏水|返潮|长霉/u, '租房出现发霉时怎样记录、沟通或考虑退租'],
  ['sample-rent-inspect', /看房|租房|入住|出租屋/u, /漏水|通风|采光|水电|合同|押金|家具|窗户/u, '签约和入住前怎样逐项核对这些条件'],
  ['sample-lighting', /灯光|台灯|顶灯|照明|光线|色温/u, /出租屋|租房|书桌|眩光|阴影|采光|灯具/u, '怎样在不大改硬装的情况下补光'],
  ['source-646909951', /地铁|通勤|往返|上班路上/u, /搬家|搬近|住处|转车|换乘|花费|耗时|分钟/u, '离单位近一点能省多少时间，是否值得搬'],
  ['sample-commute-bike', /骑行|骑车|自行车|骑电动车/u, /上下班|通勤|路线|机动车|安全|路口|摔车/u, '骑行当通勤方式时怎样选路线和装备'],
  ['family-care', /育儿|带娃|接送|养育孩子|照看孩子|产检|生了孩子|孩子出生/u, /上班|工作|辞职|保姆|老人帮忙|收入|请假|时间/u, '怎样在照顾孩子与工作之间安排时间'],
  ['source-2094440911790985403', /幼儿园|新小班|入园/u, /接送|分离|哭闹|入学|适应|准备|上学/u, '入园前怎样准备并减少孩子的分离压力'],
  ['source-614409286', /父母|爸妈|老人/u, /陪诊|生病|看病|养老|住院|照护|照顾他们/u, '离家工作时怎样安排父母就医和照护'],
  ['rel-next-distance', /异地|两地|不在一个城市|隔着屏幕/u, /回消息|联系|见面|视频|通话|等消息|冷战/u, '分隔两地时怎样约定联系频率'],
  ['rel-next-moving', /异地|两地|同城/u, /搬去|搬到|结束异地|换城市|辞职|落脚|一起生活/u, '想结束异地时怎样决定谁换城市'],
  ['rel-next-starting', /表白|告白|喜欢的人|暗恋/u, /开口|拒绝|等待|说出口|朋友|错过|确认关系/u, '怎样取舍现在开口和继续等待'],
  ['rel-next-disagreement', /争吵|冷战|争执|闹矛盾|吵架/u, /沟通|不回应|指责|道歉|说话|分歧|沉默/u, '争执之后怎样重新开口并把话说清楚'],
  ['rel-next-rebuild', /分手后|失恋|离婚后|断联|关系结束/u, /独处|恢复|失眠|社交|工作|搬走|生活|情绪/u, '关系结束以后怎样重新安排自己的生活'],
  ['rel-next-cohabitation', /同居|搬到一起|一起住|合住/u, /家务|空间|房租|收拾|卫生|分工/u, '准备一起住时怎样谈清家务和空间'],
  ['rel-next-shared-money', /婚后|夫妻|结婚|同居|一起生活|家庭开销/u, /共同账户|个人存款|彩礼|还贷|支出|共同开销|预算|各出/u, '共同生活后怎样分清共同支出和个人的钱'],
  ['rel-next-marriage', /结婚|婚姻|不婚|晚婚/u, /催婚|亲戚|单身|等待|不将就|成家|年龄/u, '面对婚恋时间表时怎样判断自己是否想结婚'],
  ['rel-next-family', /婆媳|婆婆|岳父母|双方家长|公婆/u, /干涉|边界|媳妇|决定|插手|照顾|出钱/u, '长辈参与生活时怎样和伴侣划清决定权'],
  ['sample-electronics-reuse', /旧手机|旧机|退役手机|备用机/u, /回收|备用|转卖|二手|换新|清理数据/u, '怎样选择留作备用、转卖或回收'],
  ['sample-battery', /电池健康|手机电池|换电池|电芯/u, /老化|掉电|续航|容量|意外关机|充电|换过/u, '电池状况不好时什么时候值得维修'],
  ['sample-refurbished-computer', /二手笔记本|二手电脑|MacBook/u, /验机|激活锁|电池循环|序列号|硬盘暗病|保修/u, '怎样检查二手笔记本的锁、电池和保修'],
  ['source-p-2099096120429392934', /二手相机|机身编号|镜头卡口|快门数/u, /验机|开箱|卖家|配件|样片|运输|外包装/u, '二手相机到货时如何连同包装和配件一起核对'],
  ['sample-photo-backup', /相册|照片|视频文件|原图/u, /独立备份|误删|迁移|同步|云端|损坏|找回/u, '照片迁移之后怎样建立能恢复的备份'],
  ['sample-storage', /NAS|网盘|移动硬盘|RAID|磁盘/u, /备份|容量|同步|恢复|故障|照片|存储/u, '怎样在网盘、移动硬盘和 NAS 之间取舍'],
  ['source-2015748056121890401', /数据备份|独立备份|异地备份|副本|数据恢复/u, /硬盘|误删|恢复|更换|同步|云端|故障/u, '怎样建立独立副本和测试恢复'],
  ['sample-creative-storage', /剪辑|拍摄项目|成片|视频素材|项目文件/u, /归档|命名|分类|查找|硬盘|管理|交付/u, '怎样组织素材和成片，之后还能找回来'],
  ['sample-audio-kit', /领夹麦|麦克风|收音|风噪|人声/u, /拍摄|视频|直播|嘈杂|环境声|降噪|双音轨/u, '在哪类拍摄环境值得加麦克风'],
  ['sample-edit-video', /视频|短片|Vlog|素材/u, /剪辑|配乐|转场|时间线|成片|粗剪/u, '怎样把一堆素材先剪成完整的第一版'],
  ['sample-workspace', /修照片|修图|调色|后期/u, /平板|电脑|显示器|色彩|手写笔|软件/u, '做照片后期时怎样比较平板和电脑'],
  ['sample-monitor', /外接显示器|外接屏|双屏|显示器|工位/u, /分辨率|亮度|桌面|笔记本|窗口|屏幕|眼睛/u, '外接显示器会怎样改变工位使用体验'],
  ['sample-repair', /家电|路由器|洗衣机|小电器/u, /坏了|维修|电器故障|配件|更换|保修|售后/u, '怎样对比维修费用与换新的成本'],
  ['sample-rent-gear', /二手家电|家电|洗衣机|冰箱|空调/u, /出租屋|租房|二手|搬家|买新的|预算/u, '租住时哪些家电值得买新、哪些可以收二手'],
  ['source-2065759848747348855', /烘干|洗烘|干衣机|洗衣机/u, /容量|烘两次|晾晒|空间|一体机|衣服|烘不干/u, '怎样在洗烘一体和独立烘干机之间选'],
  ['sample-air-purifier', /净化器|HEPA|滤芯|空气净化/u, /更换|滤网|耗材|运行|风量|猫毛|成本|滤芯/u, '空气净化器的滤芯、更换频率和长期成本'],
  ['sample-home-pet-clean', /养猫|猫砂|猫毛|铲屎/u, /清理|除毛|浮毛|灰尘|气味|打扫|换砂/u, '养猫以后怎样处理猫毛、猫砂和日常清洁'],
  ['source-630690603', /养猫|领养猫|领养流浪猫|猫粮/u, /预算|支出|疫苗|看病|绝育|猫砂|花钱/u, '养猫之后每个月的日常开销怎样算'],
  ['sample-cook-kit', /做饭|下厨|开火|厨具|锅具/u, /独居|厨房|一人食|做菜|省钱|电饭锅|收纳/u, '一个人在家做饭时哪些厨具真正有用'],
  ['sample-balcony', /阳台|盆栽|育苗|种菜/u, /光照|朝向|花盆|浇水|空间|预算|泥土/u, '阳台种菜怎样安排光照和有限空间'],
  ['sample-travel-plan', /独自旅行|一个人旅行|独自出门|独自出行/u, /行程|路线|住处|安全|攻略|交通|出发/u, '独自出行怎样规划路线、留出余量'],
  ['sample-travel-pack', /轻装|背包|行李|打包/u, /出行|旅途|旅行|装备|携带|重量|住宿/u, '旅途中哪些东西真的用得上'],
  ['source-1976406585547957715', /露营|扎营|营地|户外过夜/u, /天气|帐篷|路线|撤离|气温|安全|过夜/u, '第一次户外过夜怎样检查天气和撤离条件'],
  ['sample-volunteer', /志愿者|志愿服务|做志愿/u, /讲解|场馆|培训|轮班|参观|引导/u, '具体看看场馆志愿者的工作和培训'],
  ['sample-open-source', /开源|合入仓库|提交补丁|Pull Request/iu, /贡献|提交|开发|找问题|社区|代码|协作/u, '怎样从看项目走到第一次贡献'],
  ['sample-adult-study', /上班后|工作后|下班|工作之外|业余时间/u, /学习|自学|备考|练习|英语|第二技能/u, '怎样在上班之后给学习留出稳定时间'],
  ['source-p-648303441', /阅读|读书|自习|学习/u, /图书馆|自习室|公共空间|没地方|找座位/u, '怎样利用社区里能安静学习的开放空间'],
];


const segmenter = new Intl.Segmenter('zh-CN', {granularity:'word'});
const generic = new Set(('一个 一点 一次 一些 自己 别人 你们 什么 怎么 怎样 还是 如何 问题 经验 经历 工作 生活 人生 故事 后来 大家 关系 安排 数据 恢复 起来 重新 已经 以后 目前 以前 时候 快乐 成了 几年 专业 事情 联系 一起 单独 这件事 适应 差别 经验 发展 学校 大学 父母 孩子 公司 家庭 日常 选择 比较 变化 时间 条件 影响 习惯 真实 体验 环境 事情 年轻 参加 开始 准备 实际 人员 流程 情况 具体 分享 哪些 适合 有哪些 做法 办法 方式 使用 结果 推荐 应该 考虑 需要 知道 第一 次数 成本 费用 计划 过程').split(' '));
const wordCache = new Map();

function keywords(title) {
  if (!wordCache.has(title)) {
    const words = [...segmenter.segment(title)].filter(word=>word.isWordLike).map(word=>word.segment)
      .filter(word=>word.length>=2 && !generic.has(word) && /[\p{Script=Han}A-Za-z]/u.test(word));
    wordCache.set(title,new Set(words));
  }
  return wordCache.get(title);
}

export function answerEvidence(person, item) {
  if (!person) return [];
  const archive = item.readingMode === 'archive';
  const branches = item.branches ?? item.routes ?? [];
  const answerCount = branches.reduce((sum,branch)=>sum+(branch.answers ?? branch.narrators ?? []).length,0);
  const passages = [];
  if (archive) {
    if (person.excerpt) passages.push([person.excerpt,'知乎摘录']);
    if (answerCount === 1) passages.push([person.summary,'该来源的编辑导读']);
  } else {
    if (person.evidence && typeof person.evidence === 'string') passages.push([person.evidence,'收录原文摘录']);
    if (person.excerpt) passages.push([person.excerpt,'知乎摘录']);
    passages.push([person.end?.text ?? person.journey?.end,'答主经历整理']);
    for (const scene of person.scenes ?? []) passages.push([scene.text,'答主经历整理']);
    for (const section of person.story ?? []) passages.push([section,'答主经历整理']);
    passages.push([person.summary,'该回答的站内整理']);
  }
  return passages.filter(([body])=>typeof body==='string').flatMap(([body,label])=>{
    const sentences = body.match(/[^。！？；\n]+[。！？；]?/gu) ?? [];
    const rows = sentences.map(sentence=>sentence.trim())
      .filter(sentence=>sentence.length>=6 && !/^(?:原文|原帖|原材料|文章未|材料未|检索片段|目前可见|现有材料)/u.test(sentence));
    return rows.flatMap((text,i)=>{
      const next = rows[i+1];
      const combined = next && text.length+next.length<=110;
      return combined
        ? [{text,label},{text:text+next,label,combined:true}]
        : [{text,label}];
    });
  }).map((row,index)=>({...row,index}));
}

const concreteLexical = /租房|失业|实习|复读|留学|亲密|结婚|独居|夫妻|空窗|转行|求职|读博|育儿|养老|地铁|通勤|房贷|隔音|电脑|相机|耳机|咖啡|照片|领夹麦|录音|声卡|麦克风|硬盘|资料迁移|备份|回收|净化器|滤芯|租金|支出|续航|电池|通风|发霉|窗户|登山|徒步|露营|志愿者|开源|合租|室友|相册|噪音|旧手机|家电|电器|睡眠|备考|显示器|烘干|电动车|自行车|车架|背包|网盘|NAS/iu;

function permits(target, evidence, ending) {
  const text = evidence.text;
  if (target.id === 'edition-county-return' &&
      !/(?:回(?:到|了)?(?:老家|县城|家乡)|返乡|回乡|留在县城)[^。]{0,15}(?:工作|定居|生活|发展|找工作)|(?:打算|决定|选择|想要)[^。]{0,6}(?:返乡|回县城|回老家)/u.test(text)) return false;
  if (target.id === 'family-care' && /丁克|没有育儿|不生孩子|决定不生|没有孩子/u.test(text)) return false;
  if (target.id === 'repeat-or-enroll' && /已经(?:读完|工作|上班)|入职|大[二三四]|专科毕业/u.test(ending) &&
      !/再参加高考|重新准备高考/u.test(text)) return false;
  if (target.id === 'source-p-1981438800732385366' && !/NAS|RAID|磁盘崩溃|盘位/iu.test(text)) return false;
  if (target.id === 'first-job-company' || /第一份工作|首份工作/u.test(target.title)) {
    return /应届|刚毕业|校招|第一份工作|首份工作/u.test(text) &&
      !/回来后|重返职场|转行|跨到|又辞了|辞职后|离职后|工作[了过]?\d+年/u.test(ending);
  }
  if (target.id === 'rel-next-children' || target.id === 'rel-dink-vs-children') {
    return /要不要生|是否生育|考虑生育|考虑要孩子|生育意愿|丁克/u.test(text) &&
      !/怀孕|产检|已经生|带娃|孩子出生|即将养育/u.test(ending);
  }
  if (target.id === 'bigtech-vs-civil-service') {
    return /纠结|犹豫|打算|准备|考虑|要不要/u.test(text) && /考公|考编|公务员/u.test(text)
      && !/考上|考入|已入职|已经上岸/u.test(ending);
  }
  if (target.id === 'univ-phd-vs-work' || target.id === 'edition-postgrad-next') {
    return /硕士|研究生|读博|直博/u.test(text) &&
      !settledPostgradOutcome.test(ending) &&
      !/不适合科研|放下[^。]{0,9}直博|通过[^。]{0,5}答辩|办理?脱产手续/u.test(ending);
  }
  return true;
}

const settledPostgradOutcome = /博士毕业|博士论文|博士后|攻读博士|已经读博|已读博|已经工作|已经就业|已经入职|放弃读博|决定就业|进入职场|拿到[^。]{0,12}录用|工作了半年/u;
export function evidenceContinuations(item, person, candidates, ending, evidence = answerEvidence(person,item)) {
  if (!evidence.length) return [];
  const matches = [];
  for (const [id,subject,context,decision] of connections) {
    const target = candidates.get(id);
    if (!target) continue;
    for (const excerpt of evidence) {
      const a = excerpt.text.match(subject)?.[0];
      const b = excerpt.text.match(context)?.[0];
      if (!a || !b || a.includes(b) || b.includes(a) || !permits(target,excerpt,ending)) continue;
      if (/^(?:没有|没打算|并未|从未|不想|不用)/u.test(excerpt.text) && excerpt.combined) continue;
      const score = 24 + Math.min(a.length+b.length,12) + (excerpt.label.includes('摘录')?4:0) +
        (ending.includes(excerpt.text)?6:0) + (target.category===item.category?3:0) - (excerpt.combined?3:0);
      matches.push({id,excerpt,score,decision,signal:a,context:b});
    }
  }
  const adjacent = relatedReading(item,evidence,candidates,ending,keywords).filter(match=>permits(candidates.get(match.id),match.excerpt,ending));
  if (matches.length) return [...matches.sort((a,b)=>b.score-a.score || b.excerpt.index-a.excerpt.index), ...adjacent];

  // For the smaller tail, require two independent, infrequent terms from a same-category question.
  // A generic category, two partial matches, or topic metadata alone cannot supply answer evidence.
  const local = [...candidates.values()].filter(row=>row.category && row.category===item.category);
  const terms = new Map();
  for (const row of local) for (const word of keywords(row.title)) terms.set(word,(terms.get(word)??0)+1);
  for (const row of local) {
    const eligible = [...keywords(row.title)].filter(word=>(terms.get(word)??0) <= 4);
    for (const excerpt of evidence) {
      if (excerpt.combined || !permits(row,excerpt,ending)) continue;
      const found = eligible.filter(word=>excerpt.text.includes(word));
      if (found.length<2 || !found.some(word=>word.length>=3 || terms.get(word)===1)) continue;
      const distinct = found.filter(word=>!found.some(other=>other!==word && other.includes(word)));
      if (distinct.length<2 || !distinct.some(word=>concreteLexical.test(word))) continue;
      const score = distinct.reduce((sum,word)=>sum+word.length+4/terms.get(word),0);
      if (score>=9) matches.push({id:row.id,excerpt,score,signal:distinct[0],context:distinct[1]});
    }
  }
  return [...matches.sort((a,b)=>b.score-a.score || b.excerpt.index-a.excerpt.index), ...adjacent];
}

export function evidenceReason(match) {
  const {excerpt,decision,signal,context,related} = match;
  const detail = excerpt.text.length<=105 || !signal ? excerpt.text : trimToSignals(excerpt.text,signal,context);
  const continuation = decision ? (related ? '相关话题值得继续看的是' : '接着看')+decision+'。' : '可以对照另一篇同时谈到「'+signal+'」和「'+context+'」的回答。';
  return excerpt.label+'「'+detail+'」 '+continuation;
}

function trimToSignals(text, first, second) {
  const start = Math.min(text.indexOf(first),text.indexOf(second));
  const end = Math.max(text.indexOf(first)+first.length,text.indexOf(second)+second.length);
  const left = Math.max(0,start-14);
  const right = Math.min(text.length,Math.max(end+14,left+75));
  if (right-left>105) {
    const split = Math.floor((start+end)/2);
    return text.slice(left,Math.min(split,start+32))+'…'+text.slice(Math.max(split,end-37),Math.min(end+13,text.length));
  }
  return (left?'…':'')+text.slice(left,right)+(right<text.length?'…':'');
}
