function integer(name, fallback, min, max) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(name + ' 必须在 ' + min + ' 至 ' + max + ' 之间。');
  }
  return value;
}
const transport = process.env.ZHIHU_ACCESS_SECRET?.trim() ? 'https'
  : process.env.ZHIHU_USE_LOCAL_CLI === '1' ? 'cli' : null;
export const config = {
  host: process.env.HOST ?? '127.0.0.1',
  port: integer('PORT', 8787, 1, 65535),
  transport,
  trustProxy: process.env.TRUST_PROXY === '1',
  perMinute: integer('WORLDLINE_PER_MINUTE', 12, 1, 120),
  cacheSize: integer('WORLDLINE_CACHE_SIZE', 64, 1, 500),
  cacheMs: integer('WORLDLINE_CACHE_SECONDS', 3600, 60, 86400) * 1000,
  dailyModel: integer('WORLDLINE_DAILY_MODEL', 68, 0, 100)
};
