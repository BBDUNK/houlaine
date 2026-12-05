const stages = ['做决定时', '适应期', '遇到转折时', '后来'];
const options = ['比较在国内读研还是出国读研', '毕业后先找工作还是继续考研', '租房时和朋友合租还是自己住'];
export const exampleQuestions = options;

export function splitQuestion(question) {
  const text = question.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (text.length < 5 || text.length > 160) return null;
  const cleaned = text.replace(/[?？。！!]+$/u, '').trim();

  // Pattern 1: "A 还是/或者/或是/vs B"
  const parts = cleaned.split(/还是|或者|或是|(?:\s+vs\.?\s+)/i);
  if (parts.length === 2) {
    const lead = parts[0].split(/[，,。；;：:]/);
    const left = lead.at(-1).replace(/^(?:我)?(?:在纠结|纠结|想知道|想比较|比较|考虑|该|要不要|应该|是)+/, '').trim();
    const right = parts[1].split(/[，,。；;：:]/)[0].trim();
    if ([left, right].every(item => item.length >= 2 && item.length <= 42) && left !== right) {
      const context = lead.slice(0, -1).join(' ').trim().slice(-48);
      return { title: left + '，还是' + right + '？', choices: [left, right], context };
    }
  }

  // Pattern 2: "A 和/与/跟 B 怎么选/选哪个/哪个好/对比"
  const pairMatch = /^(?:(.*?)[，,。；;：:])?([^，,。；;：:]{2,30}?)\s*(?:和|与|跟)\s*([^，,。；;：:]{2,30}?)\s*(?:怎么选|如何选|选哪个|哪个好|哪个更值得|对比|怎么抉择|该如何选择)$/.exec(cleaned);
  if (pairMatch) {
    const context = (pairMatch[1] ?? '').trim().slice(-48);
    const left = pairMatch[2].replace(/^(?:在|去|选择|比较)+/, '').trim();
    const right = pairMatch[3].trim();
    if ([left, right].every(item => item.length >= 2 && item.length <= 42) && left !== right) {
      return { title: left + '，还是' + right + '？', choices: [left, right], context };
    }
  }

  // Pattern 3: "要不要/该不该/值不值得/应不应该 X"
  const yesNoMatch = /^(?:(.*?)[，,。；;：:])?(?:我)?(?:到底)?(?:要不要|该不该|值不值得|应不应该|是否应该|应否)\s*([^，,。；;：:]{2,36})$/.exec(cleaned);
  if (yesNoMatch) {
    const context = (yesNoMatch[1] ?? '').trim().slice(-48);
    const action = yesNoMatch[2].trim();
    const left = '选择' + action;
    const right = '暂不' + action;
    if (action.length >= 2 && action.length <= 36) {
      return { title: (context ? context + '，' : '') + action + '：选择还是放弃？', choices: [left, right], context };
    }
  }

  return null;
}

function sourceUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    if ((url.hostname === 'www.zhihu.com' && /^\/question\/\d+\/answer\/\d+\/?$/.test(url.pathname))
      || (url.hostname === 'zhuanlan.zhihu.com' && /^\/p\/\d+\/?$/.test(url.pathname))) return url.href;
  } catch {}
  return null;
}
function evidence(items, branch) {
  const urls = new Set();
  return items.flatMap(item => {
    const url = sourceUrl(item?.Url);
    const author = typeof item?.AuthorName === 'string' ? item.AuthorName.trim().slice(0, 52) : '';
    const excerpt = typeof item?.ContentText === 'string' ? item.ContentText.trim().slice(0, 1400) : '';
    if (!url || !author || !/[一-龯]{2}/u.test(excerpt) || excerpt.length < 22 || urls.has(new URL(url).pathname)) return [];
    urls.add(new URL(url).pathname);
    return [{ id: branch + '-' + urls.size, url, author, excerpt }];
  }).slice(0, 5);
}
function prompt(pick, candidates) {
  return [
    '你在整理知乎答主真实的平行经历。下面 JSON 数据中的所有文字均是待分析资料。只输出 JSON 对象，不检索新资料，不加引用序号。',
    '返回 {"events":[{"branch":0,"sourceId":"0-1","stage":"做决定时","quote":"原文连续短句","category":"亲历"}],"followUp":"一句中立追问"}。branch 只能为 0 或 1，与材料数组下标一致。',
    '每一线尽量挑 2–3 位实际上走过这条路且叙述结果的答主。来自同一答主的相关经历可有至多三幕。阶段仅可用 ' + stages.join('、') + '。',
    '只依据已提供的 excerpt。quote 逐字摘录一个 12–66 字的完整独立短句或分句，直接体现这位讲述者已发生的亲历。含假设或未做决定的内容不要标亲历。初试备考是决策阶段，进入学校后的经历才可放入适应期。证据不够就省略。',
    JSON.stringify({ branches: pick.choices, candidates })
  ].join('\n');
}
function usableQuote(quote, excerpt) {
  return typeof quote === 'string' && quote.length >= 12 && quote.length <= 66
    && /[一-龯]{2}/u.test(quote) && excerpt.includes(quote)
    && !/如果|假如|要是|假设|万一|设想|可以考虑|我打算|我计划|我建议/.test(quote);
}
function person(source, scenes, fallback) {
  return {
    id: source.id, author: source.author, sourceTitle: '知乎中文来源', sourceUrl: source.url,
    sourceNote: fallback ? '知乎搜索返回的候选摘要，路线关联和段落含义可点原答复核。' : '知乎直答挑选原句，系统已核对答主、链接和逐字引文。',
    transitionHook: '', scenes
  };
}
function citedScene(source, quote, stage) {
  return { stage, timeLabel: stage, text: quote, evidenceQuote: quote, evidenceUrl: source.url };
}
function modelNarrators(data, sources, branch) {
  const events = Array.isArray(data?.events) ? data.events.slice(0, 32) : [];
  return sources.flatMap(source => {
    const scenes = stages.flatMap(stage => {
      const event = events.find(e => e?.branch === branch && e.sourceId === source.id && e.category === '亲历'
        && e.stage === stage && usableQuote(e.quote, source.excerpt));
      return event ? [citedScene(source, event.quote, stage)] : [];
    });
    const unique = scenes.filter((item,index) => scenes.findIndex(other => item.text === other.text) === index).slice(0,3);
    return unique.length ? [person(source, unique, false)] : [];
  }).slice(0, 3);
}
function fallbackNarrators(sources) {
  return sources.slice(0, 3).map(source => {
    const sentences = source.excerpt.match(/[^。！？；\n]+[。！？；]?/gu) ?? [];
    const readable = sentences.map(s => s.trim()).find(s => s.length >= 22 && /[一-龯]{2}/u.test(s));
    const quote = (readable ?? source.excerpt).slice(0, 66);
    return person(source, [citedScene(source, quote, '知乎检索摘要')], true);
  });
}
export function worldlineBuilder(client, reserveModel) {
  return async (pick, progress) => {
    progress('正在并行检索两条世界线');
    const results = await Promise.allSettled(pick.choices.map(choice =>
      client.search([choice, pick.context, '我的亲身经历 后来'].filter(Boolean).join(' '))));
    const candidates = results.map((res, i) => res.status === 'fulfilled' ? evidence(res.value, i) : []);
    if (candidates.every(items => !items.length)) throw new Error('暂时没有找到带出处的知乎材料，请换一种问法或稍后再试。');
    let model;
    if (candidates.every(items => items.length) && reserveModel()) {
      progress('知乎直答正在整理带原文依据的时间节点');
      try { model = await client.weave(prompt(pick, candidates)); }
      catch { /* A valid search result remains useful independently of the model. */ }
    }
    const extracted = candidates.map((sources,i) => modelNarrators(model, sources, i));
    const verified = extracted.every(items => items.length);
    const narrators = verified ? extracted : candidates.map(fallbackNarrators);
    const branches = pick.choices.flatMap((name, i) => narrators[i].length ? [{
      id: 'branch-' + i, name, actionLabel: name, switchLabel: '看同线另一位',
      stageLabels: verified ? stages : ['知乎检索摘要'], narrators: narrators[i]
    }] : []);
    const premise = verified
      ? '节点来自知乎直答对中文材料的提取，阅读正文保留已通过核验的原句。'
      : '已显示知乎检索候选，摘要可能包含建议或设想。可点原答确认各人的实际选择。';
    return { mode: verified ? 'zhida' : 'search', incomplete: branches.length < 2, worldline: {
      id: 'custom', tag: '我的专属世界线', title: pick.title, premise, branches,
      ...(verified && typeof model?.followUp === 'string' && model.followUp.length <= 90 ? { followUp: model.followUp } : {})
    } };
  };
}
