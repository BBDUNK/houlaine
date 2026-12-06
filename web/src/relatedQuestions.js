import { sourceRef } from '../../shared/ask-schema.mjs';
import { coreText } from '../../shared/question-match.mjs';
import { branchLink } from './router.js';

const branchTopics = {
  'vocational-school/vocational': [
    { id: 'associate-next', branch: 'upgrade', title: '读完大专后，想专升本会经历什么？' },
    { id: 'work-before-college', branch: 'skills', title: '职校毕业先学手艺、进入职场，后来怎么样？' },
  ],
  'vocational-school/academic': [
    { id: 'school-arts-vs-science', title: '上了普高后，分科或选科会怎样影响后来？' },
    { id: 'college-major', title: '读完高中，怎么选一个愿意学下去的专业？' },
  ],
};

const signals = [
  /专升本|升本|读大专|专科|单招|春考|高职/u,
  /分科|选科|文科|理科|填志愿|填报志愿/u,
  /中考|职高|职业中专|普高/u,
  /读研|考研|研究生|保研/u,
  /读博|博士|博后/u,
  /留学|海外|出国/u,
  /第一份工作|求职|找工作|找开发|就业|拿到录用/u,
  /转行|跳槽|换行业|转岗/u,
  /被裁|失业|空窗|被优化/u,
  /创业|做生意|开店|摆摊|副业|独立开发|市场价值/u,
  /外企|德企|德资/u,
  /大厂|互联网企业/u,
  /公务员|考公|考编|体制内/u,
  /退休|返聘|提前退休|FIRE/iu,
  /返乡|回老家|回家乡|回乡|回县城/u,
  /租房|租住|合租|房租|找室友/u,
  /买房|买下|房贷|买住房|定居/u,
  /骑车|骑行|坐公交|地铁|通勤/u,
  /走读|住校|寄宿|宿舍/u,
  /照顾孩子|带娃|全职妈妈|育儿|托育|养孩子/u,
  /照护父母|养老|照顾老人/u,
  /异地恋|异地感情|异地伴侣/u,
  /不婚|独身|单身|成家|结婚/u,
  /数据迁移|备份|硬盘|网盘/u,
  /旧手机|二手手机|手机电池|换手机|换新机/u,
];

const titleKey = title => coreText(title).replace(/职校|职高|中专/g, '中职').replace(/还是|或者|与|和|选|读/g, '');
const peopleFor = branch => branch.narrators ?? branch.answers ?? [];
const sourceFamily = url => {
  const ref = sourceRef(url);
  return ref?.questionUrl ?? ref?.url;
};

export function recommendedQuestions(item, person, branch, catalog = [], visited = [], verified = []) {
  const prior = new Set([item.id, ...visited]);
  const currentSource = sourceFamily(person?.sourceUrl ?? person?.url);
  const currentTitle = titleKey(item.title);
  const unavailable = new Set(catalog.filter(row => row.isHot || row.isPrivateImport).map(row => row.id));
  const candidates = new Map(catalog.filter(row => !prior.has(row.id) && !unavailable.has(row.id) && titleKey(row.title) !== currentTitle).map(row => [row.id, row]));
  const choices = [];
  const used = new Set();
  const add = (id, { branch: routeId, href, title, reason } = {}) => {
    if (used.has(id) || prior.has(id) || unavailable.has(id) || choices.length >= 4) return;
    const destination = candidates.get(id);
    const routes = destination?.branches ?? destination?.routes ?? [];
    const selected = routeId ? routes.find(route => route.id === routeId) : undefined;
    const people = (selected ? [selected] : routes).flatMap(peopleFor);
    if (!href && (!people.length || (routeId && !selected))) return;
    if (currentSource && people.length && people.every(reader => sourceFamily(reader.sourceUrl ?? reader.url) === currentSource)) return;
    used.add(id);
    choices.push({ title: title ?? destination.title, href: href ?? branchLink(destination, selected?.id), reason });
  };

  for (const candidate of verified) add(candidate.id, candidate);
  if (verified.length) return choices;
  for (const candidate of branchTopics[item.id + '/' + branch?.id] ?? []) add(candidate.id, candidate);
  for (const id of person?.next ?? []) add(id);

  const paragraphs = (person?.summary ?? '').split(/\n\s*\n/);
  const last = person?.scenes?.at(-1)?.text || paragraphs.at(-1)?.trim() || person?.title || '';
  const matched = signals.filter(signal => signal.test(last));
  const scored = [...candidates.values()].map(row => {
    const routes = row.branches ?? row.routes ?? [];
    const title = [row.title, ...routes.map(route => route.name)].join(' ');
    const score = matched.filter(signal => signal.test(title)).length;
    return { row, score };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score);
  for (const link of item.links ?? []) {
    if (matched.some(signal => signal.test(link.reason ?? ''))) add(link.to, link);
  }
  for (const { row } of scored) add(row.id);
  return choices;
}
