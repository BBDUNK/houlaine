export const categories = {
  childhood: '童年与成长', school: '中学与升学', university: '大学与深造',
  career: '职场与转型', city: '城市与居住', relationships: '感情与家庭',
  later: '中年与退休',
};

export const formats = { story: '分幕故事', answers: '原答对照' };
export const genders = { woman: '女性', man: '男性', undisclosed: '未注明' };
export const threadModes = { multi: '三线 / 四线多轨', dual: '经典双线' };

export const discoveryTopics = [
  'rural', 'small-town', 'city-childhood', 'moving-childhood', 'childhood',
  'day-school', 'boarding', 'vocational', 'repeat-school', 'school-love',
  'major', 'graduate', 'associate', 'first-job', 'next-school', 'education',
  'relocate', 'return-home', 'career-change', 'housing', 'family', 'retirement',
  'work', 'city', 'relationships', 'later',
];

const featured = {
  'grad-four-paths': ['university', 'graduate', 'education', 'first-job', 'work'],
  'study-domestic-vs-abroad': ['university', 'graduate', 'education'],
  'work-vs-postgrad-retry': ['university', 'graduate', 'education', 'first-job', 'work'],
  'bigtech-vs-civil-service': ['career', 'first-job', 'career-change', 'work'],
  'pivot-vs-stay-deep': ['career', 'career-change', 'work', 'later'],
  'post-cubicle-three': ['later', 'career-change', 'work', 'retirement', 'later'],
  'city-three-tiers': ['city', 'relocate', 'return-home', 'housing', 'city'],
  'city-choice': ['city', 'relocate', 'return-home', 'city'],
  'thirty-relationship-three': ['relationships', 'family', 'relationships'],
  'childhood-three-roots': ['childhood', 'rural', 'small-town', 'moving-childhood', 'family', 'childhood'],
  'high-school-love': ['school', 'school-love', 'relationships'],
  'college-major': ['university', 'major', 'next-school', 'education'],
  'roommate-friends': ['city', 'housing', 'relationships', 'city'],
};

export function makeCatalog(questions, collections) {
  return [
    ...questions.map(question => {
      const [category, ...topics] = featured[question.id] ?? ['university'];
      return { ...question, category, topics, format: 'story', genders: ['undisclosed'] };
    }),
    ...collections.map(collection => ({
      ...collection,
      format: 'answers',
      genders: [...new Set(collection.branches.flatMap(branch => branch.answers.map(answer => answer.gender ?? 'undisclosed')))],
    })),
  ];
}

// Rank overlap with the catalog locally; common pairs carry less weight across topics.
export function relatedTopics(catalog, question, limit = 3) {
  const input = question.toLowerCase().replace(/还是|或者|要不要|怎么办|怎么选|后来|怎样|如果|是否|应该|可以|一个|如何|选择/g, ' ');
  const terms = new Set(input.match(/[a-z0-9]+/g) ?? []);
  for (const word of input.match(/[\p{Script=Han}]+/gu) ?? []) {
    if (word.length === 1 && input.trim() === word) terms.add(word);
    for (let i = 1; i < word.length; i++) terms.add(word.slice(i - 1, i + 1));
  }
  const rows = catalog.map(item => ({
    item, score: 0,
    title: item.title.toLowerCase(),
    branches: item.branches.map(branch => branch.name).join(' ').toLowerCase(),
    premise: item.premise.toLowerCase(),
  }));
  for (const term of terms) {
    const hits = rows.filter(row => row.title.includes(term) || row.branches.includes(term) || row.premise.includes(term));
    const weight = Math.log1p(rows.length / Math.max(1, hits.length));
    for (const row of hits) row.score += weight * (row.title.includes(term) ? 3 : row.branches.includes(term) ? 2 : 1);
  }
  return rows.filter(row => row.score > 0).sort((a, b) => b.score - a.score).slice(0, limit).map(row => row.item);
}
