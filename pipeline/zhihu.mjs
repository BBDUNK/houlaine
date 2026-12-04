import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rename, rm, rmdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const apiBase = 'https://developer.zhihu.com';
const authHint = '请先运行 pipeline/setup-zhihu.ps1，将知乎 Access Secret 存入系统凭证库。';

function executable() {
  if (process.env.ZHIHU_CLI_PATH) return process.env.ZHIHU_CLI_PATH;
  const local = process.env.LOCALAPPDATA;
  if (process.platform === 'win32' && (process.env.ZHIHU_CLI_HOME || local)) {
    const root = process.env.ZHIHU_CLI_HOME || join(local, 'ZhihuCLI');
    const program = join(root, 'current', 'zhihu-cli.exe');
    if (existsSync(program)) return program;
  }
  return 'zhihu-cli';
}

function parse(text) {
  try { return JSON.parse(text); } catch { return null; }
}

export async function zhihuCli(args, timeoutMs = 110000) {
  try {
    const { stdout } = await run(executable(), ['--timeout', Math.ceil(timeoutMs / 1000) + 's', ...args], {
      encoding: 'utf8', timeout: timeoutMs + 5000, maxBuffer: 8 * 1024 * 1024, windowsHide: true
    });
    const result = parse(stdout);
    if (!result) throw new Error('INVALID_CLI_RESPONSE');
    return result;
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('找不到 zhihu-cli，请先安装或设置 ZHIHU_CLI_PATH。');
    const response = parse(error.stdout) ?? parse(error.stderr);
    const code = response?.error?.code;
    const http = response?.http_status;
    if (code === 'AUTH_REQUIRED' || http === 401 || http === 403) throw new Error(authHint);
    if (Number.isInteger(http)) throw new Error('知乎 CLI 请求失败，HTTP ' + http + '。');
    if (typeof code === 'string' && /^[A-Z0-9_]+$/.test(code)) throw new Error('知乎 CLI 返回 ' + code + '。');
    throw new Error('知乎 CLI 未返回可读取的结果，请检查网络、配置或 CLI 版本。');
  }
}

export async function zhihuRequest(path, { transport = 'cli', params = {}, body, timeoutMs = 110000 } = {}) {
  if (!['cli', 'https'].includes(transport)) throw new Error('transport 必须为 cli 或 https。');
  const url = new URL(path, apiBase);
  if (url.origin !== apiBase) throw new Error('知乎 Access Secret 只允许发往 developer.zhihu.com。');
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  if (transport === 'https') {
    const secret = process.env.ZHIHU_ACCESS_SECRET?.trim();
    if (!secret) throw new Error('HTTPS 模式需要当前进程的 ZHIHU_ACCESS_SECRET。默认 CLI 模式使用系统凭证库。');
    const response = await fetch(url, {
      method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(timeoutMs), redirect: 'error',
      headers: { Authorization: 'Bearer ' + secret, 'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
        'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
    if (!response.ok) throw new Error('知乎接口返回 HTTP ' + response.status + '。');
    return response.json();
  }
  const command = ['http', 'request', '--url', url.href];
  if (!body) return (await zhihuCli(command, timeoutMs)).body;
  const dir = await mkdtemp(join(tmpdir(), 'houlaine-zhida-'));
  const requestFile = join(dir, 'request.json');
  try {
    await writeFile(requestFile, JSON.stringify(body), { flag: 'wx' });
    const response = await zhihuCli([...command, '--method', 'POST', '--body-file', requestFile], timeoutMs);
    return response.body;
  } finally {
    await rm(requestFile, { force: true });
    await rmdir(dir);
  }
}

export async function writeJson(output, value) {
  await mkdir(dirname(output), { recursive: true });
  const temporary = output + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
    await rename(temporary, output);
  } finally {
    await rm(temporary, { force: true });
  }
}
