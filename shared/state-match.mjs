// Deterministic retrieval over individually attributed states; there are no stored edges.
const vocabulary=[
 ['job-search','求职','找工作','投简历','找开发岗位','找岗位','找开发','求职面试'],
 ['first-job','第一份工作','应届','毕业入职','毕业找工作','毕业求职','校招','管培'],
 ['tech-work','互联网','写代码','程序员','开发岗','开发工作','IT行业','大厂','软件开发'],
 ['civil-job','公务员','考公','事业编','考编','体制内','国考','省考'],
 ['grad','读研','研究生','考研','硕士','读博','博士','升学','保研'],
 ['research','实验室','科研','论文','课题','研究方向','导师','学术'],
 ['study-away','留学','出国','海外学历','回国求职'],
 ['job-change','换工作','转行','跳槽','离职','裁员','求职二次','职业转换','换岗','重新就业'],
 ['business','创业','做生意','工作室','关店','经营风险','下海'],
 ['labor-pay','补偿','n+1','劳动补偿','赔偿'],
 ['severance-n-plus','n+1'],
 ['commute','通勤','上下班路上','门到门','上班路上','地铁往返'],
 ['transit','地铁','公交','换乘','轨道交通','站点','单车接驳'],
 ['rent','租房','房租','合租','出租房','租住','公寓','房源','看房'],
 ['buy-home','买房','购房','房贷','全款买','置业','住房预算'],
 ['move','搬家','跨城','异地','城市去留','搬迁','搬到','回老家','落户','离开深圳','换城市','回县城'],
 ['budget','预算','支出','固定开销','花销','压缩成本','省钱','积蓄','降薪','薪水','薪资'],
 ['family','孩子','家里人','家人','老家成家','家里老人','照顾父母'],
 ['schooling','学位','上学','私立学校','学区房','入学','学校附近','接孩子'],
 ['housing-quality','采光','隔音','噪音','睡不好','窗户','租房隔音'],
 ['appliance','家电','洗衣机','冰箱','空调','小家电','热水器'],
 ['repair','维修','拆修','保修','故障','换新','售后','坏了'],
 ['secondhand','二手','翻新','闲置','回收'],
 ['phone','手机','iphone','旧机','新机','国行'],
 ['inspection','验机','检测设备','序列号','验货','成色','暗病','隐藏id锁'],
 ['battery','电池','续航','电池健康','容量老化'],
 ['migration','数据迁移','换机','迁移','整机传输','同步数据'],
 ['backup','备份','恢复副本','恢复原件','冷备','异地副本','raid'],
 ['photos','照片','相册','影像文件','raw','视频素材','原片'],
 ['storage','网盘','nas','硬盘','存储介质','移动固态'],
 ['editing','剪辑','剪视频','修图','素材整理','后期'],
 ['refund','退款','退换','换货','交易留证','售后证据','订单证据'],
 ['pet','猫毛','养猫','猫砂','宠物'],
 ['cleaning','清洁','扫地','洗地','吸尘','打扫'],
];
const strong=new Set(['job-search','civil-job','research','study-away','job-change','business','labor-pay','severance-n-plus','commute','transit','rent','buy-home','housing-quality','schooling','appliance','inspection','battery','migration','backup','photos','storage','editing','refund','pet','cleaning']);
const text=x=>String(x??'').normalize('NFKC').toLowerCase().trim();
const contains=(hay,t)=>hay.includes(t.toLowerCase());
export function stateTopics(state) {
 if(!state)return [];
 const supplied=new Set((state.tags??[]).map(text));
 const all=text([state.description,state.evidence,...supplied].join(' '));
 return [...new Set(vocabulary.flatMap(([tag,...terms])=>supplied.has(tag)||terms.some(t=>contains(all,t))?[tag]:[]))];
}
const places=['深圳','上海','北京','广州','杭州','成都','武汉','惠州','东莞','鹤岗','长沙','广州','佛山','苏南','国外','德国'];
function exactConditions(state) {
 // Only compare mutually exclusive, explicitly declared condition dimensions.
 const c=new Map();
 for(const raw of state.conditions??[]){
  const value=text(raw);
  const m=/^(居住城市|工作城市|设备系统|教育阶段|居住条件|劳动状态)\s*[:：]\s*(.+)$/.exec(value);
  if(m)c.set(m[1],m[2]);
 }
 return c;
}
function conflicting(a,b){
 const left=exactConditions(a), right=exactConditions(b);
 for(const [category,value] of left)if(right.has(category) && right.get(category)!==value)return category;
 return '';
}
function normalEvidence(state) {
 return typeof state?.evidence==='string' && state.evidence.trim().length>=6 && state.evidence.trim().length<=22 && state.description?.trim();
}
function geography(a,b) {
 const select=s=>new Set(places.filter(place=>text([s.description,...(s.conditions??[])].join(' ')).includes(place)));
 const x=select(a),y=select(b),common=[...x].filter(t=>y.has(t));
 return {same:common.length>0,different:x.size>0&&y.size>0&&common.length===0};
}
export function scoreTransition(origin,target) {
 if(!origin||!target||origin.source===target.source||origin.topicId===target.topicId)return null;
 const a=origin.end,b=target.start;
 if(!normalEvidence(a)||!normalEvidence(b))return null;
 if(conflicting(a,b))return null;
 const tagsA=stateTopics(a),tagsB=stateTopics(b);
 const shared=tagsA.filter(t=>tagsB.includes(t));
 const anchors=shared.filter(t=>strong.has(t));
 if(!anchors.length)return null;
 const place=geography(a,b);
 const definite=origin.kind==='outcome' && target.kind==='outcome' &&
   !place.different && (anchors.filter(t=>t!=='job-change').length>=2 || anchors.length>=1&&shared.length>=2&&place.same);
 const score=shared.length*2+anchors.length*3+(place.same?2:0)-(place.different?2:0);
 if(score<5)return null;
 return {kind:definite?'state_match':'related_constraint',score,shared,acrossPlaces:place.different};
}

const names={
 'job-search':'找工作','first-job':'第一份工作','tech-work':'互联网工作','civil-job':'体制内工作',
 grad:'读研',research:'科研','study-away':'出国读书',business:'经营与创业','labor-pay':'离职补偿','severance-n-plus':'N+1 补偿','job-change':'职业转换',commute:'通勤',transit:'公共交通',rent:'租房',
 'buy-home':'买房',move:'搬家和定居',budget:'生活开销',family:'家庭',schooling:'孩子上学','housing-quality':'居住体验',
 appliance:'家电',repair:'维修和售后',secondhand:'二手',phone:'手机',inspection:'验机',battery:'电池',
 migration:'换机迁移',backup:'备份',photos:'照片和素材',storage:'存储',editing:'剪辑修图',refund:'退换货',pet:'养宠',cleaning:'清洁',
};
export function rankTransitions(origin,pool,visited=[],max=3){
 const excluded=new Set(visited);
 const best=new Map();
 for(const other of pool){
  if(excluded.has(other.topicId))continue;
  const match=scoreTransition(origin,other);
  if(!match)continue;
  const old=best.get(other.topicId);
  const weight=match.score+(match.kind==='state_match'?6:0);
  if(old&&old.weight>=weight)continue;
  const points=match.shared.slice(0,3).map(t=>names[t]??t).join('、');
  const reason=match.kind==='state_match'
    ? '上篇后来遇到的「'+points+'」，正是下一位答主写到的起始处境。'
    : '两篇材料都涉及「'+points+'」'+(match.acrossPlaces?'，但地点不同，只对照这一限制。':'，仅对照这一取舍，不把两人拼成同一条人生轨迹。');
  best.set(other.topicId,{...match,weight,target:other,origin,reason});
 }
 return [...best.values()].sort((a,b)=>b.weight-a.weight||a.target.source.localeCompare(b.target.source)).slice(0,max);
}
