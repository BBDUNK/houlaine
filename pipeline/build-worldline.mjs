import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { writeJson } from './zhihu.mjs';
import { zhihuClient } from '../server/services/zhihuClient.mjs';
import { splitQuestion, worldlineBuilder } from '../server/services/worldlineBuilder.mjs';

async function main() {
  const { values } = parseArgs({ options: {
    question: { type: 'string' }, out: { type: 'string' }, 'search-only': { type: 'boolean' },
    transport: { type: 'string', default: 'cli' }
  } });
  const pick = values.question ? splitQuestion(values.question) : null;
  if (!pick || !values.out) throw new Error('用法：node pipeline/build-worldline.mjs --question "国内读研还是出国读研" --out pipeline/raw/zhihu/worldline-draft.json [--search-only]');
  const build = worldlineBuilder(zhihuClient(values.transport), () => !values['search-only']);
  const payload = await build(pick, console.log);
  await writeJson(resolve(values.out), payload);
  console.log('已保存编辑候选：' + payload.mode + '，' + payload.worldline.branches.length + ' 条线。核对后再写入 worldlines.json。');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });

