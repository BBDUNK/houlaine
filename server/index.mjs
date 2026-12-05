import { createServer } from 'node:http';
import { stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, relative, resolve, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.mjs';
import { api } from './routes/api.mjs';
import { zhihuClient } from './services/zhihuClient.mjs';

const root = fileURLToPath(new URL('../web/dist', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.svg': 'image/svg+xml' };
const apiRoute = api(config.transport ? zhihuClient(config.transport) : null, config);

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
  const version = `"${info.size.toString(16)}-${info.mtimeMs.toString(16)}"`;
  res.setHeader('ETag', 'W/' + version);
  res.setHeader('Cache-Control', pathName.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
  const validators = req.headers['if-none-match']?.split(',').map(value => value.trim().replace(/^W\//, ''));
  if (validators?.includes(version) || validators?.includes('*')) {
    res.writeHead(304).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size });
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
    if (path.startsWith('/api/')) await apiRoute(req,res,path);
    else await staticPage(req,res,path);
  } catch (error) {
    console.error(JSON.stringify({ ts: new Date().toISOString(), level: 'error', msg: 'request_failed', code: error?.code ?? 'ERR' }));
    if (!res.headersSent) res.writeHead(400);
    res.end();
  }
});
server.listen(config.port, config.host, () => console.log('后来呢已启动，端口 ' + config.port));

