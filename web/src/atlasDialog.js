import {atlasOf} from './atlasJourney.js';
import {atlasDialog} from './views/atlasView.js';
import {bindPosterScroll} from './posterScroll.js';

export async function showAtlas(flight, fallback, universe, onStartOver) {
 const existing=document.getElementById('knowledge-atlas-dialog');
 if(existing?.open)return;
 const model=atlasOf(flight,fallback,universe);
 const selections={...flight?.selections};
 const dialog=document.createElement('dialog');
 dialog.id='knowledge-atlas-dialog';
 dialog.className='atlas-dialog';
 dialog.setAttribute('aria-labelledby','atlas-title');
 dialog.innerHTML=atlasDialog(model);
 document.body.append(dialog);
 let url='';
 const close=()=>{if(dialog.open)dialog.close();};
 const cleanup=()=>{
  if(url)URL.revokeObjectURL(url);
  window.removeEventListener('hashchange',close);
  dialog.remove();
 };
 dialog.addEventListener('close',cleanup,{once:true});
 window.addEventListener('hashchange',close);
 dialog.querySelector('[data-atlas-close]').addEventListener('click',close);
 dialog.querySelector('.atlas-start-over').addEventListener('click',()=>{
  onStartOver?.();
  close();
 });
 dialog.showModal();
 if(!model.nodes.length)return;
 const status=dialog.querySelector('.atlas-status');
 const preview=dialog.querySelector('.atlas-art');
 bindPosterScroll(dialog,preview,dialog.querySelector('#atlas-scroll-hint'));
 try{
  const {renderAtlasPoster}=await import('./atlasPoster.js');
  const blob=await renderAtlasPoster(model,{mascotUrl:import.meta.env.BASE_URL+'flight/kanshan-portrait.webp',selections});
  if(!dialog.open)return;
  url=URL.createObjectURL(blob);
  dialog.querySelector('img').src=url;
  const download=dialog.querySelector('.atlas-download');
  download.href=url;
  download.hidden=false;
  preview.hidden=false;
  status.textContent='';
 }catch{
  if(dialog.open)status.textContent='暂时没能生成图片。本次航线还在，可以展开下方文字版，或关闭后再试。';
 }
}
