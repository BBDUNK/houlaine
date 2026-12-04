import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const categories = {
  childhood: '童年与成长', school: '中学与升学', university: '大学与深造',
  career: '职场与转型', city: '城市与居住', relationships: '感情与家庭',
  later: '中年与退休'
};
const genders = { woman: '女性', man: '男性', undisclosed: '未注明' };
const discoveryTopics = [
  'rural', 'small-town', 'city-childhood', 'moving-childhood', 'childhood',
  'day-school', 'boarding', 'vocational', 'repeat-school', 'school-love',
  'major', 'graduate', 'associate', 'first-job', 'next-school', 'education',
  'relocate', 'return-home', 'career-change', 'housing', 'family', 'retirement',
  'work', 'city', 'relationships', 'later'
];
const featuredTopics = {
  'study-domestic-vs-abroad': ['graduate', 'education'],
  'work-vs-postgrad-retry': ['graduate', 'education', 'first-job', 'work'],
  'bigtech-vs-civil-service': ['first-job', 'career-change', 'work'],
  'pivot-vs-stay-deep': ['career-change', 'work', 'later'],
  'city-choice': ['relocate', 'return-home', 'city'],
  'high-school-love': ['school-love', 'relationships'],
  'college-major': ['major', 'next-school', 'education'],
  'roommate-friends': ['housing', 'relationships', 'city']
};

const errors = [];
const warnings = [];
function required(record, names, at) {
  for (const field of names) {
    if (typeof record?.[field] !== 'string' || !record[field].trim()) errors.push(at + ' 缺少 ' + field);
  }
}
function list(value, at) {
  if (Array.isArray(value) && value.length > 0) return value;
  errors.push(at + ' 需要至少一项');
  return [];
}
function url(value, at) {
  try { if (['https:', 'http:'].includes(new URL(value).protocol)) return; } catch {}
  errors.push(at + ' 需要有效的 HTTP(S) 链接');
}
function ids(records, at) {
  const seen = new Set();
  for (const item of records) {
    if (seen.has(item?.id)) errors.push(at + ' 重复 ID：' + item?.id);
    seen.add(item?.id);
  }
}
function auditMatchesStories(audit, questions) {
  const at = 'audit-sample';
  required(audit, ['questionTitle', 'routeLabel', 'author', 'sourceUrl', 'rawExcerpt'], at);
  url(audit?.sourceUrl, at + '/sourceUrl');
  const model = audit?.modelExtraction;
  required(model, ['followUpQuestion'], at + '/modelExtraction');
  for (const key of ['situation', 'chosenAction']) {
    if (typeof model?.[key] !== 'string') errors.push(at + '/modelExtraction 缺少 ' + key);
  }
  if (!['可用', '需补材料'].includes(model?.status)) errors.push(at + ' 提取判断无效');
  if (!Array.isArray(model?.events)) errors.push(at + ' 提取事件必须是数组');
  for (const [i, event] of (Array.isArray(model?.events) ? model.events : []).entries()) {
    const label = at + ' 事件 ' + (i + 1);
    required(event, ['summary', 'quote'], label);
    if (typeof event?.timeBasis !== 'string') errors.push(label + ' 缺少 timeBasis');
    if (!['亲历', '建议', '设想'].includes(event?.category)) errors.push(label + ' 分类无效');
    if (typeof event?.quote === 'string' && (typeof audit?.rawExcerpt !== 'string' || !audit.rawExcerpt.includes(event.quote))) {
      errors.push(label + ' 引文无法在样例原文定位');
    }
  }
  const notes = Array.isArray(audit?.editorNotes) ? audit.editorNotes : [audit?.editorNotes];
  if (!notes.length || notes.some(note => typeof note !== 'string' || !note.trim())) {
    errors.push(at + ' 缺少编辑核对说明');
  }
  const question = questions.find(item => item?.title === audit?.questionTitle);
  const route = (Array.isArray(question?.routes) ? question.routes : []).find(item => item?.actionLabel === audit?.routeLabel);
  const narrator = (Array.isArray(route?.narrators) ? route.narrators : []).find(item =>
    item?.author === audit?.author && item?.sourceUrl === audit?.sourceUrl);
  if (!narrator) errors.push(at + ' 题目、路线、讲述者或来源与故事不一致');
  for (const scene of list(audit?.publishedScenes, at + '/publishedScenes')) {
    required(scene, ['timeLabel', 'text'], at + '/publishedScenes');
    if (narrator && !(Array.isArray(narrator.scenes) ? narrator.scenes : []).some(item =>
      item?.timeLabel === scene?.timeLabel && item?.text === scene?.text)) {
      errors.push(at + ' 分幕与读者实际看到的内容不一致：' + (scene?.timeLabel ?? '时间标签缺失'));
    }
  }
}
function validateCollections(data, questions) {
  const collections = list(data?.collections, 'answer-collections');
  const validTopics = new Set(discoveryTopics);
  const coverage = new Set(questions.flatMap(q => featuredTopics[q.id] ?? []));
  const urls = new Set();
  let branchCount = 0;
  ids(collections, 'answer-collections');
  if (data?.version !== 1) errors.push('answer-collections 版本不受支持');
  for (const collection of collections) {
    const at = collection?.id ?? '原答主题';
    required(collection, ['id', 'title', 'premise', 'category'], at);
    if (!Object.hasOwn(categories, collection?.category)) errors.push(at + ' 分类无效');
    const topics = list(collection?.topics, at + '/topics');
    for (const topic of topics) {
      if (!validTopics.has(topic)) errors.push(at + ' 问卷标签无效：' + topic);
      coverage.add(topic);
    }
    const branches = list(collection?.branches, at + '/branches');
    if (branches.length < 2) errors.push(at + ' 至少需要两条原答分支');
    ids(branches, at);
    branchCount += branches.length;
    for (const branch of branches) {
      const path = at + '/' + branch?.id;
      required(branch, ['id', 'name'], path);
      if (branch?.topics !== undefined && (!Array.isArray(branch.topics) || branch.topics.some(topic => !topics.includes(topic)))) {
        errors.push(path + ' 分支标签须来自主题问卷标签');
      }
      for (const answer of list(branch?.answers, path + '/answers')) {
        required(answer, ['title', 'author', 'summary', 'url'], path);
        if (answer?.gender && !Object.hasOwn(genders, answer.gender)) errors.push(path + ' 性别标注无效');
        try {
          const source = new URL(answer?.url);
          const pattern = source.host === 'www.zhihu.com' ? /^\/question\/\d+\/answer\/\d+\/?$/ :
            source.host === 'zhuanlan.zhihu.com' ? /^\/p\/\d+\/?$/ : null;
          if (source.protocol !== 'https:' || source.username || source.password || !pattern?.test(source.pathname)) {
            throw new Error('不是知乎原答或专栏链接');
          }
          const canonical = source.origin + source.pathname.replace(/\/$/, '');
          if (urls.has(canonical)) errors.push(path + ' 出处重复：' + canonical);
          urls.add(canonical);
        } catch { errors.push(path + ' 需要可定位的知乎原答或专栏链接'); }
      }
    }
  }
  for (const topic of validTopics) {
    if (!coverage.has(topic)) errors.push('问卷选项缺少内容：' + topic);
  }
  return `原答目录校验通过：${collections.length} 个主题 / ${branchCount} 条分支 / ${urls.size} 个不重复出处。`;
}
async function main() {
  const file = process.argv[2] ? resolve(process.argv[2]) : new URL('../web/public/data/worldlines.json', import.meta.url);
  const data = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
  required(data, ['version'], 'stories');
  const upgraded = data && Object.hasOwn(data, 'worldlines');
  const questions = upgraded
    ? list(data.worldlines, 'worldlines').map(q => ({ ...q, routes: q?.branches }))
    : list(data?.questions, 'questions');
  ids(questions, 'questions');
  let routeCount = 0, narratorCount = 0, sceneCount = 0;
  for (const q of questions) {
    required(q, ['id', 'tag', 'title', 'premise'], '题目');
    const routes = list(q?.routes, q?.id + '/routes');
    if (routes.length < 2) errors.push(q?.id + ' 需要至少两条世界线');
    ids(routes, q?.id);
    routeCount += routes.length;
    for (const route of routes) {
      const path = [q?.id, route?.id].join('/');
      required(route, ['id', 'actionLabel', 'switchLabel'], path);
      const stages = upgraded ? list(route?.stageLabels, path + '/stageLabels') : [];
      if (upgraded) {
        required(route, ['name'], path);
        if (new Set(stages).size !== stages.length || stages.some(stage => typeof stage !== 'string' || !stage.trim())) {
          errors.push(path + ' 时间节点必须为不重复的文字');
        }
      }
      const narrators = list(route?.narrators, path + '/narrators');
      ids(narrators, path);
      narratorCount += narrators.length;
      for (const [i, person] of narrators.entries()) {
        const at = path + '/' + person?.id;
        required(person, ['id', 'author', 'sourceTitle', 'sourceUrl'], at);
        url(person?.sourceUrl, at + '/sourceUrl');
        if (typeof person?.transitionHook !== 'string' || (i < narrators.length - 1 && !person.transitionHook.trim())) errors.push(at + ' 缺少过渡句字段或同路过渡文案');
        if (person?.followUp !== undefined) required(person.followUp, ['quote', 'question'], at + '/followUp');
        const scenes = list(person?.scenes, at + '/scenes');
        sceneCount += scenes.length;
        for (const [j, scene] of scenes.entries()) {
          const label = at + ' 幕' + (j + 1);
          required(scene, ['timeLabel', 'text', 'evidenceQuote', 'evidenceUrl'], label);
          if (upgraded && !stages.includes(scene?.stage)) errors.push(label + ' 时间节点不在世界线中');
          url(scene?.evidenceUrl, label + '/evidenceUrl');
          const size = typeof scene?.text === 'string' ? Array.from(scene.text).length : 0;
          if (size < 35 || size > 180) warnings.push(label + ' 字数 ' + size + '（建议 35–180）');
        }
      }
    }
  }
  const auditPath = process.argv[3] ? resolve(process.argv[3])
    : process.argv[2] ? null : new URL('../web/public/data/audit-sample.json', import.meta.url);
  if (auditPath) {
    const audit = JSON.parse((await readFile(auditPath, 'utf8')).replace(/^\uFEFF/, ''));
    auditMatchesStories(audit, questions);
  }
  let collectionStatus;
  if (!process.argv[2]) {
    const file = new URL('../web/public/data/answer-collections.json', import.meta.url);
    collectionStatus = validateCollections(JSON.parse(await readFile(file, 'utf8')), questions);
  }
  warnings.forEach(message => console.warn('提醒：' + message));
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`结构校验通过：${questions.length} 题 / ${routeCount} 条路线 / ${narratorCount} 位讲述者 / ${sceneCount} 幕；${warnings.length} 条字数提醒。`);
  if (auditPath) console.log('溯源样例引文与阅读分幕一致。');
  if (collectionStatus) console.log(collectionStatus);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
