export const networkEntry = '#/network/shenzhen';

const galaxies = [
  { id: 'shenzhen', title: '在深圳工作多年，留下还是回老家？', tone: 'blue',
    people: [
      { id: 'rex', author: 'Rex', title: '留在深圳，把孩子的生活安顿下来',
        source: 'https://www.zhihu.com/question/556052538/answer/2705893991',
        start: '在深圳工作，原打算攒钱回老家发展。',
        story: [
          '年轻时，Rex 给深圳这段生活设过一个期限。他想先在这里攒些钱，然后回老家买房发展。后来有了孩子，去哪里生活，也变成了孩子在哪里上学、在哪里落户的问题。',
          '写下回答时，他在深圳已经待了十年，两个孩子也在深圳上学。他倾向于继续留下，住房却还没有定下来。他考虑过在深圳继续租房，也提到将来可以去东莞或惠州买房。',
        ], end: { keys: ['housing-undecided', 'schooling-family'], text: '打算留在深圳，两个孩子已在这里上学，住房还没定。' } },
      { id: 'zmpy', author: 'Zmpy', title: '回县城成家，还是想念深圳的工作机会',
        source: 'https://www.zhihu.com/question/332917869/answer/1023509445',
        start: '在深圳工作五年后回到长沙下辖的县城。',
        story: [
          'Zmpy 在深圳工作了五年，后来回到长沙下辖的一个县城。离开之后，他仍然喜欢深圳的天气，也惦记着那里的资源和工作机会。最初决定回去的原因，他在回答里没有细说。',
          '离开深圳第三年，他已经在亲戚介绍下结婚。家里希望他在本地找一份收入合适的工作，把重心放在新组建的家庭上。他想回深圳再工作几年，家人则有不同看法。回答写到这场分歧为止。',
        ], end: { text: '已在老家成家，仍想回深圳工作，家人希望他留在本地。' } },
    ] },
  { id: 'housing', startKey: 'housing-undecided', title: '在深圳工作，继续租房还是去周边买？', tone: 'jade',
    people: [
      { id: 'sanrenxing', author: '三人行', title: '在老家买房，在深圳租住，把孩子接来',
        source: 'https://www.zhihu.com/question/606155596/answer/3641420014',
        start: '夫妻在深圳工作，老家县城有房，孩子早期在老家上幼儿园。',
        story: [
          '三人行在老家县城买了房，夫妻俩在深圳工作和租住。孩子刚上幼儿园时留在老家。以前打视频，孩子对他们有些陌生。后来他们把孩子接到深圳，幼儿园大班就在深圳读。',
          '写回答时，孩子已经读二年级。因为社保积分不够，他们选了私立学校，在学校附近租了两房一厅。夫妻都骑电动车上班，家里的老人也来深圳帮忙带孩子。他觉得生活安稳，很庆幸当时把孩子接了过来。',
        ], end: { text: '一家人在深圳租住，孩子在附近上学，老人帮忙照看。' } },
      { id: 'xiafeng', author: '夏风笑颜', title: '惠阳买房，每天通勤到深圳后海',
        source: 'https://www.zhihu.com/question/336353631/answer/1974165142716580157',
        start: '在深圳后海做 IT，正在按可承担的预算选房。',
        story: [
          '夏风笑颜在深圳后海做 IT。他担心行业波动，给房子设了一个自己能承担的预算。深圳的房价超出了这个范围，他最终在临近坪山的惠阳全款买了房，2023 年底入住。',
          '房子定下来后，上班变成了每天跨城。他先骑电动车去沙田地铁站，再换线到后海。一趟通常要一个半小时到一小时四十分钟。他早上八点多出门，晚上九点前回家。',
        ], end: { key: 'cross-city', text: '住惠阳，在深圳后海上班，单程通勤约一个半小时到一小时四十分钟。' } },
    ] },
  { id: 'commute', startKey: 'cross-city', title: '住惠州、在深圳工作，每天往返还是平日分开住？', tone: 'amber',
    people: [
      { id: 'luodi', author: '落地风尘', title: '每天从惠阳往返深圳，重新算通勤账',
        source: 'https://www.zhihu.com/question/336353631/answer/2074147440584816543',
        start: '在深圳工作，2023 年在临深惠阳买房。',
        story: [
          '落地风尘买的惠阳小区门口有公交。去深圳上班时，他先乘公交到沙田地铁站，再转地铁到工作地点。他写下自己通常的早晨行程，从七点十九分出门，到八点五十分抵达后海。',
          '之前住深圳西丽时，他也要坐公交再换地铁，通勤大约一小时。用自己的日常作比较，他觉得搬到惠阳后的耗时还能接受。',
        ], end: { text: '继续从惠阳每天通勤到深圳后海，认为耗时可以接受。' } },
      { id: 'feima', author: '飞马', title: '平日住深圳，周末回惠州，后来退掉了深圳的租房',
        source: 'https://www.zhihu.com/question/336353631/answer/3067246321',
        start: '夫妻在深圳工作，房子买在惠州大亚湾。',
        story: [
          '飞马在深圳大鹏工作，买房后平日多住公司宿舍，周末回惠州。妻子在深圳龙华工作，为了靠近单位，两人还在龙华租了一处房子。两边的住处，各自照顾的是工作和家庭的需要。',
          '儿子出生后，他更新了回答。龙华的房子已经退租，一家人常住惠州。婴儿车、换尿布台和孩子的用品占去许多空间，他反倒觉得之前买的房子小了些。',
        ], end: { text: '孩子出生后退掉龙华租房，写下更新时一家常住惠州。' } },
    ] },
];

// Reuse an existing story to exercise a second destination during the interaction pass.
galaxies.push({
  id: 'schooling',
  startKey: 'schooling-family',
  title: '住在深圳，孩子的上学怎么安排？',
  tone: 'blue',
  people: galaxies.find(item => item.id === 'housing').people.filter(person => person.id === 'sanrenxing'),
});

export const networkGalaxyIds=Object.freeze(galaxies.map(galaxy=>galaxy.id));

export function networkContext(route) {
  const galaxy = galaxies.find(item => item.id === route.id);
  if (!galaxy) return null;
  const person = galaxy.people.find(item => item.id === route.person);
  if (route.person && !person) return null;
  const root = `#/network/${galaxy.id}`;
  const href = person ? `${root}/${person.id}` : root;
  return { galaxy, person, root, href, next: route.next,
    following: person ? galaxies.filter(item => (person.end.keys ?? [person.end.key]).some(key => key && item.startKey === key)) : [] };
}


export function networkJumpReason(person, destination) {
 const reasons = {
  'rex/housing':'两个孩子已在深圳上学，住房还没有定。接着对照继续租房和去周边买的取舍。',
  'rex/schooling':'准备让孩子留在深圳读书，可以接着看其他家庭怎样处理入学和照看。',
  'xiafeng/commute':'答主买房后要在惠阳和深圳之间往返，可以接着比较跨城通勤与两地居住。',
 };
 return reasons[person?.id+'/'+destination?.id] ?? '';
}
