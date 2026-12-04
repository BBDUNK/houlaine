import { loadEnvFile } from 'node:process';
import { readFile, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { parseArgs } from 'node:util';

const usage = '用法：node extract.mjs <原文.txt> --author "作者" --url "https://…" --out ./out.json';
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
async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    author: { type: 'string' }, url: { type: 'string' }, out: { type: 'string' }, help: { type: 'boolean' }
  } });
  if (values.help) { console.log(usage); return; }
  if (positionals.length !== 1 || ![values.author, values.url, values.out].every(nonempty)) throw new Error(usage);
  httpUrl(values.url);
  const input = resolve(positionals[0]);
  const output = resolve(values.out);
  if (input === output) throw new Error('输出路径需与输入材料分开。');
  const raw = (await readFile(input, 'utf8')).trim();
  if (!raw) throw new Error('输入材料为空。');
  try { loadEnvFile(fileURLToPath(new URL('.env', import.meta.url))); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const { LLM_API_BASE: base, LLM_API_KEY: key, LLM_MODEL: model } = process.env;
  if (![base, key, model].every(nonempty)) throw new Error('请在 pipeline/.env 或环境变量中填写 LLM_API_BASE、LLM_API_KEY 和 LLM_MODEL。');
  const endpoint = httpUrl(base);
  endpoint.pathname = endpoint.pathname.replace(/\/+$/, '') + '/chat/completions';
  const prompt = await readFile(new URL('prompts/extract-story.txt', import.meta.url), 'utf8');
  const response = await fetch(endpoint, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(120000),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({ model, response_format: { type: 'json_object' }, messages: [
      { role: 'system', content: prompt },
      { role: 'user', content: JSON.stringify({ author: values.author, sourceUrl: values.url, rawText: raw }) }
    ] })
  });
  if (!response.ok) throw new Error(`模型接口返回 HTTP ${response.status}。请核对接口地址、模型、额度与 JSON 输出支持。`);
  const payload = await response.json();
  const answer = payload.choices?.[0]?.message?.content;
  if (!nonempty(answer)) throw new Error('模型返回了空结果。');
  const fence = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(answer.trim());
  let result;
  try { result = JSON.parse((fence?.[1] ?? answer).trim()); }
  catch { throw new Error('模型返回的正文不是有效 JSON。'); }
  validateResult(result, raw);
  const record = { author: values.author, sourceUrl: values.url, model, modelExtraction: result };
  await mkdir(dirname(output), { recursive: true });
  const temporary = output + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, JSON.stringify(record, null, 2) + '\n', { flag: 'wx' });
    await rename(temporary, output);
  } finally { await rm(temporary, { force: true }); }
  console.log('已保存提取候选稿：' + output);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
