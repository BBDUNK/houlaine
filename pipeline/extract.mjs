import { loadEnvFile } from 'node:process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { writeJson, zhihuRequest } from './zhihu.mjs';

const usage = '用法：node extract.mjs <原文.txt> --author "作者" --url "https://…" --out ./out.json [--provider zhihu --transport cli --model zhida-fast-1p5]';
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
function httpUrl(value) {
  const parsed = new URL(value);
  if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error('链接需为 HTTP(S) 地址。');
  return parsed;
}
function validateResult(result, raw) {
  if (!result || !['可用', '需补材料'].includes(result.status) || !Array.isArray(result.events)
    || typeof result.situation !== 'string' || typeof result.chosenAction !== 'string'
    || !nonempty(result.followUpQuestion)) throw new Error('模型结果缺少规定字段或状态。');
  for (const [i, event] of result.events.entries()) {
    if (!event || !['亲历', '建议', '设想'].includes(event.category) || typeof event.timeBasis !== 'string'
      || !nonempty(event.summary) || !nonempty(event.quote) || !raw.includes(event.quote)) {
      throw new Error(`事件 ${i + 1} 字段无效，或定位引文无法在输入中找到。`);
    }
  }
  if (result.status === '可用' && (!nonempty(result.chosenAction) || !result.events.some(e => e.category === '亲历'))) {
    throw new Error('可用候选稿缺少实际行动或亲历证据。');
  }
}
async function compatibleCompletion(messages) {
  try { loadEnvFile(fileURLToPath(new URL('.env', import.meta.url))); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const { LLM_API_BASE: base, LLM_API_KEY: key, LLM_MODEL: model } = process.env;
  if (![base, key, model].every(nonempty)) throw new Error('请在 pipeline/.env 或环境变量中填写 LLM_API_BASE、LLM_API_KEY 和 LLM_MODEL。');
  const endpoint = httpUrl(base);
  endpoint.pathname = endpoint.pathname.replace(/\/+$/, '') + '/chat/completions';
  const response = await fetch(endpoint, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(120000),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({ model, response_format: { type: 'json_object' }, messages })
  });
  if (!response.ok) throw new Error(`模型接口返回 HTTP ${response.status}。请核对接口地址、模型、额度与 JSON 输出支持。`);
  return { model, payload: await response.json() };
}

async function zhidaCompletion(messages, { transport, model = 'zhida-fast-1p5' }) {
  if (!['zhida-fast-1p5', 'zhida-thinking-1p5', 'zhida-agent'].includes(model)) {
    throw new Error('请输入官方支持的知乎直答模型。');
  }
  // Zhida treated the final user message as a standalone request in live tests.
  const content = messages[0].content + '\n\n请处理下方 JSON 的 rawText，并按上面的格式只输出一个 JSON 对象。\n' + messages[1].content;
  const payload = await zhihuRequest('/v1/chat/completions', {
    transport, body: { model, messages: [{ role: 'user', content }], stream: false }
  });
  return { model, payload };
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    author: { type: 'string' }, url: { type: 'string' }, out: { type: 'string' }, help: { type: 'boolean' },
    provider: { type: 'string', default: 'compatible' }, transport: { type: 'string' }, model: { type: 'string' }
  } });
  if (values.help) { console.log(usage); return; }
  if (positionals.length !== 1 || ![values.author, values.url, values.out].every(nonempty)) throw new Error(usage);
  httpUrl(values.url);
  const input = resolve(positionals[0]);
  const output = resolve(values.out);
  if (input === output) throw new Error('输出路径需与输入材料分开。');
  const raw = (await readFile(input, 'utf8')).trim();
  if (!raw) throw new Error('输入材料为空。');
  if (!['compatible', 'zhihu'].includes(values.provider)) throw new Error('provider 必须为 compatible 或 zhihu。');
  if (values.provider === 'compatible' && (values.transport || values.model)) {
    throw new Error('--transport 和 --model 用于 --provider zhihu。');
  }
  const prompt = await readFile(new URL('prompts/extract-story.txt', import.meta.url), 'utf8');
  const messages = [
    { role: 'system', content: prompt },
    { role: 'user', content: JSON.stringify({ author: values.author, sourceUrl: values.url, rawText: raw }) }
  ];
  const { model, payload } = values.provider === 'zhihu'
    ? await zhidaCompletion(messages, values) : await compatibleCompletion(messages);
  const answer = payload?.choices?.[0]?.message?.content;
  if (!nonempty(answer)) throw new Error('模型返回了空结果。');
  const fence = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(answer.trim());
  let result;
  try { result = JSON.parse((fence?.[1] ?? answer).trim()); }
  catch { throw new Error('模型返回的正文不是有效 JSON。'); }
  validateResult(result, raw);
  const record = { author: values.author, sourceUrl: values.url, provider: values.provider, model, modelExtraction: result };
  await writeJson(output, record);
  console.log('已保存提取候选稿：' + output);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
