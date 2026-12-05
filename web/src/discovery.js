import { editionBridges } from './knowledgeLinks.js';
export const categories = {
  childhood: '童年与成长', school: '中学与升学', university: '大学与深造',
  career: '职场与转型', city: '城市与居住', relationships: '感情与家庭',
  later: '中年与退休', hobbies: '兴趣与生活', tech: '科技与创作', culture: '社会与文化', shopping:'购物与消费', creative:'内容创作', travel:'旅行与文化', research:'我的新问题',
};

export const formats = { story: '亲历故事', answers: '原答对照' };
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

const earlyAliases={
 'grad-four-paths':['大学毕业后怎么选工作考公考研出国','大学毕业怎么办','应届毕业工作或考研'],
 'study-domestic-vs-abroad':['国内读研还是出国留学','留学与国内读研','考研和出国怎么选'],
 'city-choice':['深圳还是回老家','深圳留还是走','留深圳还是回老家'],
 'bigtech-vs-civil-service':['进互联网大厂还是考公','去大厂还是进体制'],
};
export function makeCatalog(questions, collections) {
  return [
    ...questions.map(question => {
      const [category, ...topics] = featured[question.id] ?? ['university'];
      return { ...question, category, topics, aliases:earlyAliases[question.id], format: 'story', genders: ['undisclosed'] };
    }),
    ...collections.map(collection => ({
      ...collection,
      links: collection.links ?? editionBridges[collection.id] ?? [],
      format: 'answers',
      genders: [...new Set(collection.branches.flatMap(branch => branch.answers.map(answer => answer.gender ?? 'undisclosed')))],
    })),
  ];
}