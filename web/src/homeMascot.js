export const homeMascotClips = Object.freeze([
  {name:'greet', duration:4000},
  {name:'idle', duration:5000},
  {name:'laptop', duration:6000},
  {name:'sway', duration:3000},
]);

export function shuffleMascotClips(previous, random = Math.random) {
  const clips = [...homeMascotClips];
  for (let i=clips.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [clips[i],clips[j]]=[clips[j],clips[i]];
  }
  if (clips[0].name===previous) [clips[0],clips[1]]=[clips[1],clips[0]];
  return clips;
}

// These existing GIFs are authored to repeat forever. Remove only their
// application loop block so the browser plays exactly one pass per selection.
const loopBlock = [0x21,0xff,0x0b,...new TextEncoder().encode('NETSCAPE2.0'),3,1,0,0,0];
export function mascotSinglePlay(bytes) {
  for (let i=13;i+loopBlock.length<=bytes.length;i++) {
    if (!loopBlock.every((value,j)=>bytes[i+j]===value)) continue;
    const once=new Uint8Array(bytes.length-loopBlock.length);
    once.set(bytes.subarray(0,i));
    once.set(bytes.subarray(i+loopBlock.length),i);
    return once;
  }
  return bytes;
}

export function mountHomeMascot(panel, base = import.meta.env?.BASE_URL ?? './') {
  let picture = panel.querySelector('[data-home-mascot]');
  if (!picture) return () => {};
  const poster=picture.getAttribute('src');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime=new AbortController();
  const cache=new Map();
  let visible=false, running=false, timer=0, token=0, playingUrl='', previous='', deck=[];
  const canPlay=()=>visible&&!reduce.matches&&!document.hidden&&panel.isConnected;
  const revoke=url=>{if(url) URL.revokeObjectURL(url);};

  async function play(generation) {
    if (!canPlay() || generation!==token) return;
    if (!deck.length) deck=shuffleMascotClips(previous);
    const clip=deck.shift();
    previous=clip.name;
    try {
      const next=picture.cloneNode(false);
      async function fetchClip(extension) {
        const key=clip.name+'.'+extension;
        let blob=cache.get(key);
        if (!blob) {
          const response=await fetch(base+'kanshan/'+key,{signal:lifetime.signal});
          if (!response.ok) throw new Error('Mascot clip unavailable');
          blob=extension==='gif'
            ? new Blob([mascotSinglePlay(new Uint8Array(await response.arrayBuffer()))],{type:'image/gif'})
            : await response.blob();
          cache.set(key,blob);
        }
        if (generation!==token || !canPlay()) return null;
        const url=URL.createObjectURL(blob);
        try {
          await new Promise((resolve,reject)=>{
            next.onload=resolve;
            next.onerror=reject;
            next.src=url;
          });
          return url;
        } catch(error) {
          revoke(url);
          throw error;
        }
      }
      let url;
      try { url=await fetchClip('webp'); }
      catch {
        if (generation!==token || !canPlay()) return;
        url=await fetchClip('gif');
      }
      if(!url)return;
      if (generation!==token || !canPlay()) {revoke(url);return;}
      next.dataset.mascotClip=clip.name;
      picture.replaceWith(next);
      picture=next;
      revoke(playingUrl);
      playingUrl=url;
      timer=setTimeout(()=>void play(generation),clip.duration+300);
    } catch {
      if (generation===token && canPlay()) timer=setTimeout(()=>void play(generation),1800);
    }
  }

  function update() {
    if (canPlay()===running) return;
    running=!running;
    const generation=++token;
    clearTimeout(timer);
    if (running) timer=setTimeout(()=>void play(generation),350);
    else {
      picture.src=poster;
      delete picture.dataset.mascotClip;
      revoke(playingUrl);
      playingUrl='';
    }
  }

  const visibility=new IntersectionObserver(rows=>{visible=rows[0].isIntersecting;update();});
  visibility.observe(picture.closest('.question-web-kanshan') ?? panel);
  document.addEventListener('visibilitychange',update);
  reduce.addEventListener('change',update);
  return ()=>{
    lifetime.abort();
    visibility.disconnect();
    document.removeEventListener('visibilitychange',update);
    reduce.removeEventListener('change',update);
    ++token;
    clearTimeout(timer);
    revoke(playingUrl);
  };
}
