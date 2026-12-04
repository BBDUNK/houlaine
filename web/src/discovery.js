export const categories = {
  childhood: '童年与成长', school: '中学与升学', university: '大学与深造',
  career: '职场与转型', city: '城市与居住', relationships: '感情与家庭',
  later: '中年与退休',
};

export const formats = { story: '分幕故事', answers: '原答对照' };
export const genders = { woman: '女性', man: '男性', undisclosed: '未注明' };

export const discoveryTopics = [
  'rural', 'small-town', 'city-childhood', 'moving-childhood', 'childhood',
  'day-school', 'boarding', 'vocational', 'repeat-school', 'school-love',
  'major', 'graduate', 'associate', 'first-job', 'next-school', 'education',
  'relocate', 'return-home', 'career-change', 'housing', 'family', 'retirement',
  'work', 'city', 'relationships', 'later',
];

const featured = {
  'study-domestic-vs-abroad': ['university', 'graduate', 'education'],
  'work-vs-postgrad-retry': ['university', 'graduate', 'education', 'first-job', 'work'],
  'bigtech-vs-civil-service': ['career', 'first-job', 'career-change', 'work'],
  'pivot-vs-stay-deep': ['career', 'career-change', 'work', 'later'],
  'city-choice': ['city', 'relocate', 'return-home', 'city'],
  'high-school-love': ['relationships', 'school-love', 'relationships'],
  'college-major': ['university', 'major', 'next-school', 'education'],
  'roommate-friends': ['city', 'housing', 'relationships', 'city'],
};
const featuredBranchTopics = {
  'back-home': ['return-home'],
  'stay-shenzhen': ['relocate'],
  'study-domestic': ['graduate'],
  'study-abroad': ['graduate'],
  'direct-work': ['first-job', 'work'],
  'postgrad-retry': ['graduate', 'education'],
  'quit-and-pivot': ['career-change'],
};

export function makeCatalog(questions, collections) {
  return [
    ...questions.map(question => {
      const [category, ...topics] = featured[question.id] ?? ['university'];
      const branches = question.branches.map(branch => ({ ...branch, topics: featuredBranchTopics[branch.id] ?? [] }));
      return { ...question, branches, category, topics, format: 'story', genders: ['undisclosed'] };
    }),
    ...collections.map(collection => ({
      ...collection,
      format: 'answers',
      genders: [...new Set(collection.branches.flatMap(branch => branch.answers.map(answer => answer.gender ?? 'undisclosed')))],
    })),
  ];
}
