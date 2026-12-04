import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { writeJson, zhihuCli, zhihuRequest } from './zhihu.mjs';

const usage = [
  'node pipeline/fetch-zhihu.mjs search --query "深圳 回长沙" --out pipeline/raw/zhihu/city-search.json',
  'node pipeline/fetch-zhihu.mjs answers --question-url https://www.zhihu.com/question/123 --limit 20 --offset 0 --out pipeline/raw/zhihu/city-answers.json',
  'node pipeline/fetch-zhihu.mjs recommend --query "深圳去留" --count 5 --out pipeline/raw/zhihu/city-topics.json',
  'node pipeline/fetch-zhihu.mjs hot --limit 10 --out pipeline/raw/zhihu/hot.json',
  '支持 --transport cli（默认）或 https。'
].join('\n');

function integer(text, fallback, min, max, name) {
  if (text === undefined) return fallback;
  const value = Number(text);
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(name + ' 必须在 ' + min + ' 至 ' + max + ' 之间。');
  }
  return value;
}

function makeRequest(command, values) {
  if (command === 'answers') {
    const questionUrl = new URL(values['question-url']);
    if (questionUrl.origin !== 'https://www.zhihu.com' || !/^\/question\/\d+\/?$/.test(questionUrl.pathname)
      || questionUrl.username || questionUrl.password) throw new Error('请使用完整的知乎问题链接。');
    const limit = integer(values.limit, 20, 1, 50, '--limit');
    const offset = integer(values.offset, 0, 0, Number.MAX_SAFE_INTEGER, '--offset');
    return {
      cli: ['question', 'answers', '--question-url', questionUrl.href, '--limit', String(limit), '--offset', String(offset)],
      path: '/api/v1/content/question_answers', params: { QuestionUrl: questionUrl.href, Limit: limit, Offset: offset }
    };
  }
  if (command === 'hot') {
    const limit = integer(values.limit, 30, 1, 30, '--limit');
    return { cli: ['hot', '--limit', String(limit)], path: '/api/v1/content/hot_list', params: { Limit: limit } };
  }
  const query = values.query?.trim();
  if (!query) throw new Error('--query 不能为空。');
  const search = command === 'search';
  const count = search ? integer(values.count, 10, 1, 10, '--count') : integer(values.count, 5, 1, 20, '--count');
  return {
    cli: [...(search ? ['search', 'zhihu'] : ['question', 'recommend']), '--query', query, '--count', String(count)],
    path: search ? '/api/v1/content/zhihu_search' : '/api/v1/user/question_recommendations',
    params: { Query: query, Count: count }
  };
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    'question-url': { type: 'string' }, query: { type: 'string' }, count: { type: 'string' },
    limit: { type: 'string' }, offset: { type: 'string' }, out: { type: 'string' },
    transport: { type: 'string', default: 'cli' }, help: { type: 'boolean' }
  } });
  if (values.help) { console.log(usage); return; }
  const [command] = positionals;
  if (positionals.length !== 1 || !['search', 'answers', 'recommend', 'hot'].includes(command) || !values.out?.trim()) {
    throw new Error(usage);
  }
  const request = makeRequest(command, values);
  const payload = values.transport === 'cli' ? await zhihuCli(request.cli)
    : await zhihuRequest(request.path, { transport: values.transport, params: request.params });
  if (payload?.Code !== 0 || !Array.isArray(payload.Data?.Items)) {
    const code = typeof payload?.Code === 'number' ? '（Code ' + payload.Code + '）' : '';
    throw new Error('知乎接口未返回有效候选内容' + code + '。');
  }
  const { Items, Paging, HasMore } = payload.Data;
  const candidates = Items.map(item => ({
    id: item.ContentID || item.ContentToken || null, type: item.ContentType || null,
    title: item.Title || null, author: item.AuthorName || null,
    sourceUrl: item.Url, excerpt: item.ContentText ?? item.Summary ?? '',
    voteUpCount: item.VoteUpCount ?? null,
    authorityLevel: item.AuthorityLevel ?? null,
    comments: Array.isArray(item.CommentInfoList) ? item.CommentInfoList.map(comment => comment.Content).filter(Boolean) : []
  }));
  const output = resolve(values.out);
  await writeJson(output, { source: '知乎开放平台', command, request: request.params,
    capturedAt: new Date().toISOString(), excerptType: '候选摘要或截取文本', paging: Paging, hasMore: HasMore, candidates });
  console.log('已保存 ' + candidates.length + ' 条候选至 ' + output);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
