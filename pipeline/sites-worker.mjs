import {readFile,readdir,mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {build} from '../web/node_modules/vite/dist/node/index.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const dist=join(root,'web','dist');
const out=resolve(process.argv[2]??join(root,'preview-worker','dist','server','index.js'));
const known={'.gif':'image/gif','.html':'text/html','.svg':'image/svg+xml','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp'};
const pairs=[];
async function walk(d) {
 for(const child of await readdir(join(dist,d),{withFileTypes:true})){
  const name=d+'/'+child.name;
  if(child.isDirectory())await walk(name);
  else{
   // Other official gifs are kept in Git, but the current product only uses greet.gif.
   if(name.startsWith('/kanshan/') && name!=='/kanshan/greet.gif')continue;
   const suffix=name.slice(name.lastIndexOf('.')),type=known[suffix];
   if(!type)continue;
   const file=await readFile(join(dist,name));
   pairs.push([name,[type+(type.startsWith('text/')||suffix==='.json'?'; charset=utf-8':''),file.toString('base64'),'"'+createHash('sha256').update(file).digest('hex').slice(0,24)+'"']]);
  }
 }
}
await walk('');
if(!pairs.find(([name])=>name==='/index.html'))throw Error('run npm run build first');
await mkdir(dirname(out),{recursive:true});
const temp=await mkdtemp(join(tmpdir(),'zhitu-worker-'));
const entry=join(temp,'index.mjs');
let result;
try{
 await writeFile(entry,`import {makeSitesWorker} from ${JSON.stringify(join(root,'server','sitesWorker.mjs'))}; export default makeSitesWorker(${JSON.stringify(Object.fromEntries(pairs))});`);
 result=await build({configFile:false,build:{write:false,minify:true,target:'es2022',lib:{entry,formats:['es'],fileName:'index'}}});
}finally{await rm(temp,{recursive:true,force:true});}
const groups=Array.isArray(result)?result:[result];
const code=groups.flatMap(g=>g.output??[]).find(o=>o.type==='chunk'&&o.isEntry)?.code;
if(!code)throw Error('failed to build bundled Worker');
await writeFile(out,code);
console.log('Sites Worker packaged',pairs.length,'assets',Buffer.byteLength(code),'bytes');
