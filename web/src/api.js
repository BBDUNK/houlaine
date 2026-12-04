const endpoint = name => import.meta.env.BASE_URL + 'api/' + name;

export async function generationAvailable() {
  try {
    const response = await fetch(endpoint('health'), { signal: AbortSignal.timeout(3000) });
    return response.ok && (await response.json()).generationAvailable === true;
  } catch { return false; }
}

export async function generateWorldline(question, onProgress, signal) {
  const response = await fetch(endpoint('worldline/generate'), {
    method: 'POST', signal, headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
    body: JSON.stringify({ question })
  });
  if (!response.ok) {
    const issue = await response.json().catch(() => null);
    throw new Error(issue?.error ?? '实时生成暂不可用，可以先看精选世界线。');
  }
  if (!response.headers.get('content-type')?.includes('application/x-ndjson') || !response.body) {
    throw new Error('当前页面未连接生成服务，可以先看精选世界线。');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let tail = '', result;
  try {
    while (true) {
      const { done, value } = await reader.read();
      tail += decoder.decode(value, { stream: !done });
      const lines = tail.split('\n');
      tail = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        if (event.type === 'progress') onProgress(event.message);
        if (event.type === 'error') throw new Error(event.message);
        if (event.type === 'result') result = event;
      }
      if (done) break;
    }
  } finally { await reader.cancel().catch(() => {}); }
  if (!result?.worldline?.branches?.length) throw new Error('暂时没有足够的知乎材料，请换一个问法。');
  return result;
}
