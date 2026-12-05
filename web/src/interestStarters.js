import {flightSteps,optionsForStep} from './flight.js';

// These are possible *questions*, never example results. Tapping one uses live search.
const seed={
 education:['大学选专业时，兴趣和就业前景怎么取舍？','学习压力太大时怎么调整自己的节奏？','选了不喜欢的专业，怎么判断要不要转专业？'],
 'domestic-grad':['考研该怎么选学校和专业？','怎么判断自己适不适合读研究生？','毕业后先工作再考研，真实体验怎么样？'],
 'abroad-grad':['出国读研，预算和专业怎么权衡？','出国留学回来找工作，怎样准备？','读研选学校还是选导师？'],
 'school-life':['高中住校和走读，真实体验有哪些差别？','转学后如何适应新学校？','高中如何在学习和休息之间找到平衡？'],
 'new-environment':['刚到一个陌生城市工作，怎么建立新生活？','第一次独居，需要先准备什么？','搬家后怎么重新认识朋友？'],
 'first-job':['大学毕业第一份工作，选大公司还是小公司？','第一次租房要注意什么？','毕业找工作，怎么判断岗位适不适合自己？'],
 'career-change':['工作几年后想转行，怎么判断值不值得？','准备离开一份稳定工作，要先算哪些账？','裸辞后空档半年，怎么重新找工作？'],
 city:['在大城市工作久了，回小城市适应吗？','每天通勤时间太长，值得搬家吗？','选一座城市长期生活，应该优先看什么？'],
 relationships:['一个人长期独居，真实感受是什么？','异地恋什么时候适合结束异地？','亲密关系中怎样保留自己的生活空间？'],
 'family-care':['离家工作多年，怎么平衡工作和照顾父母？','为了离父母近一些，该不该考虑换工作？','白天上班时，怎样安排家中老人的日常照护？'],
 later:['提前退休以后，日子过得怎么样？','人到中年想换一种工作方式，先准备什么？','工作压力大，怎么重新安排自己的生活？'],
};
const byBackground={
 rural:{'first-job':'小城市毕业后去大城市找工作，准备多少钱合适？','career-change':'回到家乡重新找工作，哪些成本最容易被忽略？',city:'留在大城市工作，还是回县城发展？','family-care':'家在小城，在外地工作的子女怎么照顾父母？'},
 'city-childhood':{'first-job':'第一份工作，长通勤和高房租怎么权衡？','career-change':'在熟悉的城市转行还是去外地找机会？',city:'留在熟悉的城市，还是换座城市生活？',relationships:'独居和与家人同住，体验有哪些不同？'},
 'moving-childhood':{'first-job':'毕业工作去新城市，怎么判断适合长期待吗？','career-change':'为了换行业搬去新城市，代价都有哪些？',city:'常年搬家，怎样确定适合自己长期住的城市？','new-environment':'频繁搬家后，怎么在新地方建立稳定的生活？'},
};
const younger={
 education:['填高考志愿时，怎么提前了解一个专业？','选科时，怎样兼顾喜欢的学科和未来升学？','如果暂时不知道喜欢什么专业，可以先做什么？'],
 'new-environment':['转学后如何适应新班级？','刚到新学校时，怎么开始认识同学？','搬家对学生的学习和日常有什么变化？'],
 relationships:['在学校里闹矛盾，怎么跟朋友重新说开？','刚认识新同学时，怎么把关系处自然？','喜欢一个人时，怎么平衡自己的学习和生活？'],
};
export function interestStarters(selections={}) {
 const [age,childhood,fork]=flightSteps;
 if(!age.options.some(x=>x.id===selections.age)||!childhood.options.some(x=>x.id===selections.childhood))return [];
 const selected=optionsForStep(fork,selections).find(x=>x.id===selections.fork);
 if(!selected)return [];
 const terms=selections.age==='under-18'&&younger[selected.id]?younger[selected.id]:seed[selected.id]??[];
 const extra=byBackground[selections.childhood]?.[selected.id];
 return [...new Set([terms[0],extra,...terms.slice(1)].filter(Boolean))].slice(0,4);
}
