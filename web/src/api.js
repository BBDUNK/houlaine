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

export async function loadHotTopics() {
  const fetchList=async (url,live)=>{
    const response=await fetch(url,{signal:AbortSignal.timeout(2400),cache:live?'no-store':'default'});
    if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))return null;
    const data=await response.json();
    return data.items?.length?{...data,live}:null;
  };
  try { const live=await fetchList(endpoint('hot-forks'),true); if(live)return live; } catch {}
  try { const snapshot=await fetchList(import.meta.env.BASE_URL+'data/hot-snapshot.json',false); if(snapshot)return snapshot; } catch {}
  return {items:[]};
}

export async function askZhihu(question,signal,context={}) {
 const response=await fetch(endpoint('ask'),{method:'POST',signal,headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({question,...context})});
 const data=await response.json().catch(()=>null);
 if(!response.ok || !data){
  const error=new Error(data?.error??(response.status===401?'请使用有权限的 ChatGPT 账号重新打开预览。':'该预览暂时无法实时检索知乎，请稍后再试。'));
  error.status=response.status;
  error.code=data?.code;
  const retry=Number(response.headers.get('retry-after')??data?.retryAfter??data?.retryAfterSeconds);
  if(Number.isFinite(retry)&&retry>0)error.retryAfter=Math.min(Math.ceil(retry),300);
  throw error;
 }
 return data;
}

export async function loadPrivateSamples() {
 try{
  const response=await fetch(endpoint('ask/samples'),{signal:AbortSignal.timeout(1800),cache:'no-store'});
  if(!response.ok)return [];
  const data=await response.json();return Array.isArray(data?.samples)?data.samples:[];
 }catch{return [];}
}
