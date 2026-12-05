import { categories, makeCatalog, relatedTopics } from './discovery.js';

export const firstMap = 'city-choice';
const cues = [
  '房贷',
  '房租',
  '买房',
  '通勤',
  '加班',
  '工资',
  '收入',
  '存款',
  '父母',
  '孩子',
  '户口',
  '导师',
  '论文',
  '实习',
  '转行',
  '复读',
  '考研',
  '独居',
  '结婚',
  '失业',
  '焦虑',
  '面试',
];
export function makeMap(topic) {
  const branches = topic.branches.map((branch) => ({
    id: branch.id,
    name: branch.name,
    stages: branch.stageLabels ?? [],
    people: (branch.narrators ?? branch.answers).map((person) => ({
      id: person.id ?? new URL(person.url).pathname.split('/').filter(Boolean).at(-1),
      name: person.author,
      caption: person.badge || person.title || person.sourceTitle,
      url: person.sourceUrl ?? person.url,
      followUp: person.followUp,
      moments: person.scenes?.map((s) => ({
        label: s.timeLabel,
        stage: s.stage,
        text: s.text,
        quote: s.evidenceQuote || '',
        url: s.evidenceUrl || person.sourceUrl,
      })) ?? [{ label: person.title, stage: '原答导读', text: person.summary, quote: '', url: person.url }],
    })),
  }));
  return {
    id: topic.id,
    title: topic.title,
    premise: topic.premise,
    category: topic.category,
    topics: topic.topics ?? [],
    mode: topic.mode ?? topic.format,
    incomplete: topic.incomplete === true,
    branches,
  };
}
export const buildMaps = (stories, collections) => makeCatalog(stories, collections).map(makeMap);
export const answerCount = (map) => map.branches.reduce((n, b) => n + b.people.length, 0);
export const categoryName = (map) => categories[map.category] ?? '我的提问';

export function mapLink(map, branch, person, index = 0) {
  const params = new URLSearchParams();
  if (branch) params.set('branch', branch.id);
  if (person) {
    params.set('answer', person.id);
    params.set('step', String(index));
  }
  return '#/map/' + encodeURIComponent(map.id) + (params.size ? '?' + params : '');
}

export function selectNode(map, params) {
  const branch = map.branches.find((b) => b.id === params.get('branch')) ?? map.branches[0];
  const person = branch.people.find((p) => p.id === params.get('answer')) ?? branch.people[0];
  const initial = map.id === firstMap && !params.size ? 1 : 0;
  const step = Number(params.get('step') ?? initial);
  const index = person.moments[step] && Number.isInteger(step) ? step : 0;
  return { map, branch, person, index, moment: person.moments[index] };
}
export function entries(maps) {
  return maps.flatMap((map) =>
    map.branches.flatMap((branch) =>
      branch.people.flatMap((person) =>
        person.moments.map((moment, index) => ({
          map,
          branch,
          person,
          moment,
          index,
          href: mapLink(map, branch, person, index),
        })),
      ),
    ),
  );
}
const canon = (raw) => raw.split(/[?#]/)[0].replace(/\/$/, '');
const questionUrl = (raw) => canon(raw).match(/^https:\/\/www\.zhihu\.com\/question\/\d+(?=\/answer\/)/)?.[0];
const wording = (m) => m.text + ' ' + m.quote;
const lenses = [
  ['housing', '住房开支', ['房贷', '房租', '买房', '租房', '房价', '首付']],
  ['work', '工作机会', ['工作机会', '找工作', '就业', '面试', '招聘', '失业', '转行']],
  ['money', '收入与积蓄', ['工资', '薪资', '收入', '存款', '攒钱', '月薪']],
  ['family', '家庭牵挂', ['家人', '父母', '孩子', '小朋友', '伴侣', '结婚', '家里人']],
  ['study', '学业进展', ['考研', '考试', '论文', '导师', '毕业', '复读']],
  ['time', '时间与精力', ['加班', '通勤', '休息', '熬夜', '周末', '睡眠']],
  ['belong', '生活适应', ['归属感', '适应', '孤独', '焦虑', '后悔', '压力']],
];
export function concernGroups(map) {
  return lenses
    .map(([id, name, terms]) => {
      const hits = [];
      for (const branch of map.branches)
        for (const person of branch.people) {
          // Prefer a match in the author's own words over an editorial paraphrase.
          let best;
          person.moments.forEach((m, index) => {
            const term = terms.find((t) => m.quote.includes(t)) || terms.find((t) => m.text.includes(t));
            if (!term) return;
            const quoted = m.quote.includes(term);
            if (!best || (quoted && !best.quoted)) best = { branch, person, index, term, quoted };
          });
          if (best) hits.push(best);
        }
      return { id, name, hits };
    })
    .filter((g) => g.hits.length)
    .sort((a, b) => b.hits.length - a.hits.length);
}

export function connections(nodes, selected) {
  const url = canon(selected.moment.url);
  const question = questionUrl(url);
  const words = cues.filter((w) => wording(selected.moment).includes(w));
  const ranked = [];
  for (const node of nodes) {
    const other = canon(node.moment.url);
    if (
      node.map.id === selected.map.id &&
      node.person.id === selected.person.id &&
      node.branch.id === selected.branch.id
    )
      continue;
    const shared = words.filter((w) => wording(node.moment).includes(w));
    let score, reason;
    if (other === url && node.map.id !== selected.map.id) {
      score = 100;
      reason = '同一原文，另一个收录问题';
    } else if (question && questionUrl(other) === question) {
      score = 70;
      reason = '同一知乎问题下的另一份回答';
    } else if (shared.length && node.map.id !== selected.map.id) {
      score = 50 + shared.length;
      reason = '都提到「' + shared[0] + '」';
    } else if (node.map === selected.map && node.branch !== selected.branch) {
      score = 30;
      reason = '同一路口的另一种选择';
    } else if (
      node.map !== selected.map &&
      selected.map.category &&
      node.map.category === selected.map.category
    ) {
      score = 10;
      reason = '同属「' + categoryName(node.map) + '」';
    } else continue;
    ranked.push({ node, score, reason });
  }
  ranked.sort((a, b) => b.score - a.score);
  const taken = new Set(),
    reasons = new Set(),
    result = [];
  for (const distinct of [true, false]) {
    for (const hit of ranked) {
      const key = canon(hit.node.moment.url);
      if (taken.has(key) || (distinct && reasons.has(hit.reason))) continue;
      result.push(hit);
      taken.add(key);
      reasons.add(hit.reason);
      if (result.length === 3) return result;
    }
  }
  return result;
}

export function searchIndex(maps, nodes, input, category = '') {
  const query = input.trim().toLowerCase();
  const pool = maps.filter((m) => !category || m.category === category);
  if (!query) return pool.map((map) => ({ map, href: mapLink(map) }));
  const eligible = new Set(pool);
  const found = new Map();
  for (const n of nodes) {
    if (!eligible.has(n.map)) continue;
    const fields = [
      n.person.name,
      n.moment.quote,
      n.moment.label,
      n.map.title,
      n.branch.name,
      n.person.caption,
      n.moment.text,
      n.map.premise,
      categoryName(n.map),
    ];
    const exact = fields.findIndex((v) => v?.toLowerCase().includes(query));
    const terms = cues.filter((w) => query.includes(w) && wording(n.moment).includes(w));
    const score =
      exact >= 0 ? 20 - exact : terms.length * 2 + Number(terms.some((t) => n.moment.quote.includes(t)));
    if (!score || found.get(n.map)?.score >= score) continue;
    const term = exact >= 0 ? query : terms[0];
    const matchField =
      exact >= 0 ? fields[exact] : n.moment.quote.includes(term) ? n.moment.quote : n.moment.text;
    const start = matchField.toLowerCase().indexOf(term);
    const snippet =
      (start > 16 ? '…' : '') + matchField.slice(Math.max(0, start - 16), start + term.length + 42);
    found.set(n.map, { ...n, score, snippet, term, href: n.href + '&mark=' + encodeURIComponent(term) });
  }
  if (found.size) return [...found.values()].sort((a, b) => b.score - a.score);
  return relatedTopics(pool, input, 8).map((map) => ({ map, href: mapLink(map), related: true }));
}

export function legacyLink(kind, map, branchId, params) {
  const branch = map.branches.find((b) => b.id === (branchId || params.get('_route'))) ?? map.branches[0];
  const person =
    branch.people.find((p) => p.id === (params.get('person') || params.get(branch.id))) ?? branch.people[0];
  let stage = params.get('stage');
  if (kind === 'compare' && params.has('_stage')) {
    const chosen = (params.get('_lanes') || '').split(',');
    const shown = map.branches.filter((b) => chosen.includes(b.id));
    const stages = [
      ...new Set((shown.length >= 2 ? shown : map.branches).flatMap((b) => b.stages.slice(0, -1))),
    ];
    stage =
      Number(params.get('_stage')) === stages.length
        ? branch.stages.at(-1)
        : stages[Number(params.get('_stage'))];
  }
  const index = stage ? person.moments.findIndex((m) => m.stage === stage) : 0;
  return mapLink(map, branch, person, Math.max(0, index));
}
