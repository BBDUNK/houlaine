import {getNodeProviderRuntime} from './providerRuntime.mjs';
import { zhihuRequest } from '../../pipeline/zhihu.mjs';

export function zhihuClient(transport) {
  const runtime=transport==='https'?getNodeProviderRuntime(process.env.ZHIHU_ACCESS_SECRET?.trim()):null;
  const get = (name, params) => zhihuRequest('/api/v1/content/' + name, { params, transport, timeoutMs: 10000 });
  async function content(name, params) {
    if(runtime && name!=='hot_list')return runtime.content(name==='zhihu_search'?'search':'answers',params);
    const payload = runtime?await runtime.hot(params):await get(name, params);
    if (payload?.Code !== 0 || !Array.isArray(payload.Data?.Items)) throw new Error('知乎内容接口暂不可用。');
    return payload.Data.Items;
  }
  return {
    search: query => content('zhihu_search', { Query: query, Count: 8 }),
    answers: questionUrl => content('question_answers', { QuestionUrl: questionUrl, Limit: 20 }),
    hot: () => content('hot_list', { Limit: 10 }),
    async weave(prompt) {
      const body={model: 'zhida-fast-1p5', stream: false, messages: [{ role: 'user', content: prompt }]};
      const result=runtime?await runtime.analyze(body,{timeout:18000}):await zhihuRequest('/v1/chat/completions',{transport,timeoutMs:18000,body});
      const content = result?.choices?.[0]?.message?.content;
      if (typeof content !== 'string') throw new Error('知乎直答未返回有效内容。');
      return JSON.parse(content.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1'));
    }
  };
}
