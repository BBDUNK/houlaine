import {createStartLimiter,safeProviderDetails,getNodeProviderRuntime} from '../services/providerRuntime.mjs';
import { createHash } from 'node:crypto';
import { createQuestionAgent } from '../services/questionAgent.mjs';
import { createAnswerReader } from '../services/answerReader.mjs';
import { memoryCache } from '../services/memoryCache.mjs';
import { splitQuestion, worldlineBuilder, exampleQuestions } from '../services/worldlineBuilder.mjs';

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}
function clientIp(req, config) {
  if (config.trustProxy) {
    const forwarded = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
    const real = String(req.headers['x-real-ip'] ?? '').trim();
    if (forwarded) return forwarded.slice(0, 64);
    if (real) return real.slice(0, 64);
  }
  return req.socket.remoteAddress ?? 'unknown';
}

function requestError(status, message) { return Object.assign(new Error(message), { status }); }
const cacheKey = pick => createHash('sha256').update(pick.title + '\0' + pick.context).digest('hex');
async function readPayload(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) {
    throw requestError(415, '请求格式必须是 JSON。');
  }
  const max = 2048;
  if (Number(req.headers['content-length']) > max) throw requestError(413, '问题太长了。');
  const chunks = [];
  let length = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > max) { req.resume(); throw requestError(413, '问题太长了。'); }
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw requestError(400, '无法读取问题。'); }
}

const readQuestion=async req=>(await readPayload(req))?.question;

export function api(client, config) {
  const reserveAsk=createStartLimiter();
  const runtime=getNodeProviderRuntime(process.env.ZHIHU_ACCESS_SECRET?.trim());
  const readAnswer=createAnswerReader({runtime});
  const askAgent=createQuestionAgent({runtime});
  const cache = memoryCache(config.cacheSize);
  const rates = memoryCache(256);
  const pending = new Map();
  let day, used = 0, hotRequest;
  function reserveModel() {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format();
    if (day !== today) { day = today; used = 0; }
    if (used >= config.dailyModel) return false;
    used += 1;
    return true;
  }
  const build = worldlineBuilder(client, reserveModel);

  function task(key, pick) {
    if (pending.has(key)) return pending.get(key);
    if (pending.size >= 4) throw requestError(429, '正在生成的世界线较多，请稍等再试。');
    const active = { listeners: new Set(), step: null };
    active.promise = Promise.resolve().then(() => build(pick, step => {
      active.step = step;
      for (const send of active.listeners) send(step);
    })).then(result => {
      cache.put(key, result, result.mode === 'zhida' ? config.cacheMs : Math.min(config.cacheMs, 5 * 60 * 1000));
      return result;
    }).finally(() => pending.delete(key));
    pending.set(key, active);
    return active;
  }
  async function sendWorldline(req, res, key, pick) {
    const stored = cache.get(key);
    const active = stored ? null : task(key, pick);
    const streaming = req.headers.accept?.includes('application/x-ndjson');
    if (!streaming) {
      json(res, 200, { ...(stored ?? await active.promise), cached: !!stored });
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' });
    const write = value => { if (!res.destroyed) res.write(JSON.stringify(value) + '\n'); };
    const progress = message => write({ type: 'progress', message });
    if (active) {
      active.listeners.add(progress);
      res.once('close', () => active.listeners.delete(progress));
    }
    progress(stored ? '读取已生成的世界线' : active.step ?? '正在拆解你的选择');
    try { write({ type: 'result', ...(stored ?? await active.promise), cached: !!stored }); }
    catch (error) { write({ type: 'error', message: error.message }); }
    finally { res.end(); }
  }

  async function hot() {
    const saved = cache.get('hot');
    if (saved) return saved;
    if (!hotRequest) hotRequest = client.hot().then(items => {
      const results = items.flatMap((item,index) => {
        try {
          const url = new URL(item.Url);
          return url.origin === 'https://www.zhihu.com' && !url.username && !url.password &&
            /^\/question\/\d+\/?$/.test(url.pathname) && typeof item.Title === 'string' && item.Title.trim()
            ? [{ title: item.Title.trim(), sourceUrl: url.origin+url.pathname, rank:index+1 }] : [];
        } catch { return []; }
      });
      const result = {items:results,asOf:new Date().toISOString()};
      cache.put('hot', result, 15 * 60 * 1000);
      return result;
    }).finally(() => { hotRequest = null; });
    return hotRequest;
  }

  if (client && process.env.WORLDLINE_WARM_EXAMPLES === '1') {
    (async () => {
      for (const sample of exampleQuestions) {
        const pick = splitQuestion(sample);
        try { await task(cacheKey(pick), pick).promise; } catch { /* Example remains retryable. */ }
      }
    })();
  }
  return async (req,res,path) => {
    try {
      if (path === '/api/health' && req.method === 'GET') {
        json(res, 200, { ok: true, generationAvailable: Boolean(client) });
      } else if(path==='/api/ask' && req.method==='POST'){
        const origin=req.headers.origin;
        if(origin && new URL(origin).host!==req.headers.host)throw requestError(403,'请从知途页面提交问题。');
        try{
          json(res,200,await askAgent.search(await readPayload(req),{reserve:()=>reserveAsk(clientIp(req,config)),scope:clientIp(req,config)}));
        }catch(error){
          const {status,code,stage,retryAfter}=safeProviderDetails(error);
          if(retryAfter)res.setHeader('Retry-After',String(retryAfter));
          json(res,status,{error:error?.status?error.message:'知乎接口暂未响应，本次不会跳转。',code,stage,...(retryAfter?{retryAfter}:{}),...(error?.trace?{trace:error.trace}:{})});
        }
      } else if ((path==='/api/answer/original'||path==='/api/answer/analyze') && req.method==='POST'){
        const origin=req.headers.origin;
        if(origin && new URL(origin).host!==req.headers.host)throw requestError(403,'请从知途页面提交。');
        const analyze=path.endsWith('/analyze'), key=path+':'+clientIp(req,config), now=Date.now();
        const rate=rates.get(key)??{count:0,reset:now+60000};
        if(rate.count>=(analyze?5:12))throw requestError(429,'操作过快，请稍后再试。');
        rate.count++;rates.put(key,rate,rate.reset-now);
        json(res,200,await readAnswer(await readPayload(req),{analyze,scope:clientIp(req,config)}));
      } else if (path === '/api/hot-forks' && req.method === 'GET') {
        if (!client) throw requestError(503, '当前环境未启用知乎接口。');
        json(res, 200, await hot());
      } else if (path === '/api/worldline/generate' && req.method === 'POST') {
        if (!client) throw requestError(503, '当前环境未启用实时生成。你仍可阅读预设世界线。');
        const ip = clientIp(req, config);
        const now = Date.now();
        const rate = rates.get(ip) ?? { count: 0, reset: now + 60000 };
        if (rate.count >= config.perMinute) {
          res.setHeader('Retry-After', Math.ceil((rate.reset - now) / 1000));
          throw requestError(429, '生成太频繁了，请稍等再试。');
        }
        rate.count += 1;
        rates.put(ip, rate, rate.reset - now);
        const question = await readQuestion(req);
        const pick = typeof question === 'string' ? splitQuestion(question) : null;
        if (!pick) throw requestError(422, '请写出两种选择（如「A 还是 B」「A 和 B 怎么选」或「要不要做某事」），最多 160 字。');
        await sendWorldline(req, res, cacheKey(pick), pick);
      } else json(res, 404, { error: '未找到接口' });
    } catch (error) {
      if (!res.headersSent) json(res, error.status ?? 502, { error: error.status ? error.message : '暂时无法取得知乎结果，请稍后再试。' });
      else res.end();
    }
  };
}
