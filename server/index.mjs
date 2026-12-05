import { createServer } from 'node:http';
import { stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, relative, resolve, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.mjs';
import { api } from './routes/api.mjs';
import { zhihuClient } from './services/zhihuClient.mjs';
import {zhihuRequest} from '../pipeline/zhihu.mjs';
import {makeExploreSearch} from './services/exploreSearch.mjs';

const root = fileURLToPath(new URL('../web/dist', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.svg': 'image/svg+xml' };
const apiRoute = api(config.transport ? zhihuClient(config.transport) : null, config);

const exploreEnabled=Boolean(config.transport);
const explore=makeExploreSearch({request:(path,opts)=>zhihuRequest(path,{...opts,transport:config.transport})});
const limits=new Map();
function exploreJson(res,status,body){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...(status===429?{'Retry-After':'10'}:{})});
 res.end(JSON.stringify(body));
}
async function exploreRoute(req,res,path){
 if(path==='/api/explore/status'&&req.method==='GET')return exploreJson(res,200,{available:exploreEnabled});
 if(path!=='/api/explore'||req.method!=='POST')return exploreJson(res,405,{error:'请求方式不可用。'});
 if(!exploreEnabled)return exploreJson(res,503,{error:'实时服务未开启，请用固定样本继续。'});
 if(req.headers['sec-fetch-site']==='cross-site'||!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return exploreJson(res,415,{error:'仅接受本站 JSON 请求。'});
 const ip=req.socket.remoteAddress||'unknown';
 const now=Date.now(),w=limits.get(ip);
 if(w&&w.until>now&&w.count>=6)return exploreJson(res,429,{error:'请求过于频繁。'});
 limits.set(ip,w?.until>now?{...w,count:w.count+1}:{count:1,until:now+60000});
 if(limits.size>500)limits.delete(limits.keys().next().value);
 try{
  let size=0,chunks=[];
  for await (const chunk of req){
   size+=chunk.length;
   if(size>1024)return exploreJson(res,413,{error:'问题太长。'});
   chunks.push(chunk);
  }
  let body;
  try{body=JSON.parse(Buffer.concat(chunks).toString());}catch{return exploreJson(res,400,{error:'问题格式无效。'});}
  return exploreJson(res,200,{groups:await explore(body?.question)});
 }catch(e){
  const status=[422,429,503].includes(e.status)?e.status:502;
  return exploreJson(res,status,{error:'实时查询暂不可用，固定样本仍可继续。'});
 }
}

async function staticPage(req,res,path) {
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
  const pathName = decodeURIComponent(path);
  if (pathName.includes('\\') || pathName.includes('\0')) { res.writeHead(400).end(); return; }
  const file = resolve(root, '.' + (pathName === '/' ? '/index.html' : pathName));
  const child = relative(root, file);
  const type = types[extname(file)];
  if (!type || child === '..' || child.startsWith('..' + sep) || isAbsolute(child)) { res.writeHead(404).end(); return; }
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size,
    'Cache-Control': pathName.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' });
  if (req.method === 'HEAD') res.end();
  else {
    const stream = createReadStream(file);
    stream.on('error', () => res.destroy());
    res.once('close', () => stream.destroy());
    stream.pipe(res);
  }
}

const server = createServer({ requestTimeout: 35000, headersTimeout: 15000 }, async (req,res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if(path==='/api/explore'||path==='/api/explore/status')await exploreRoute(req,res,path);
    else if (path.startsWith('/api/')) await apiRoute(req,res,path);
    else await staticPage(req,res,path);
  } catch (error) {
    console.error(JSON.stringify({ ts: new Date().toISOString(), level: 'error', msg: 'request_failed', code: error?.code ?? 'ERR' }));
    if (!res.headersSent) res.writeHead(400);
    res.end();
  }
});
server.listen(config.port, config.host, () => console.log('知途已启动，端口 ' + config.port));

