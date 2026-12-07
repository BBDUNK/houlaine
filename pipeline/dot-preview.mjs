import { cp, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const target = process.argv[2];
if (!target) throw new Error('先 npm run build，再运行 node pipeline/dot-preview.mjs <预览目录>');
const dir = resolve(target);
if (dir.endsWith('.html')) throw new Error('私有预览需要完整目录，不是单页 HTML。');
await mkdir(dir,{recursive:true});
await cp(new URL('../web/dist/', import.meta.url),dir,{recursive:true});
console.log(dir);
