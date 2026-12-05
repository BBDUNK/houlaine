// Create a standalone preview with the identical reader, without bundled legacy pages, data, or credentials.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
const target = resolve(process.argv[2] ?? 'dist/dot-preview.html');
const read = p => readFile(new URL('../web/src/' + p, import.meta.url), 'utf8');
const names = ['network.js','dot-route.js','dot-votes.js','dot-view.js','dot-app.js'];
const files = await Promise.all(names.map(read));
const code = files.map((source, index) => index === 2
  ? source.replace(/^export default /m, 'const votes = ')
  : source.replace(/^import[^\n]*\n/gm, '').replace(/^export /gm, '')
).join('\n');
const style = await read('dot.css');
const html = '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#f6f8fc"><title>知径</title><style>' + style + '</style><div id="dot-app"></div><script>' + code.replace(/<\/script/gi, '<\\/script') + '</script></html>';
await mkdir(dirname(target), { recursive: true });
await writeFile(target, html);
console.log(target);
