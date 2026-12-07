export function bindPosterScroll(dialog,preview,hint) {
 const update=()=>{
  const long=preview.scrollHeight-preview.clientHeight>1;
  hint.hidden=!long;
  if(long)preview.setAttribute('tabindex','0');
  else preview.removeAttribute('tabindex');
 };
 const observer=new ResizeObserver(update);
 observer.observe(preview);
 observer.observe(preview.firstElementChild);
 preview.firstElementChild.addEventListener('load',update);
 dialog.addEventListener('close',()=>observer.disconnect(),{once:true});
 dialog.addEventListener('wheel',event=>{
  if(event.ctrlKey||event.shiftKey||event.target.closest?.('.atlas-route')||!event.deltaY)return;
  const limit=preview.scrollHeight-preview.clientHeight;
  if(preview.hidden||limit<=1)return;
  const unit=event.deltaMode===1?20:event.deltaMode===2?preview.clientHeight:1;
  const next=Math.min(limit,Math.max(0,preview.scrollTop+event.deltaY*unit));
  if(Math.abs(next-preview.scrollTop)<1)return;
  if(event.cancelable){event.preventDefault();preview.scrollTop=next;}
 },{passive:false});
 preview.addEventListener('keydown',event=>{
  const amount={ArrowDown:42,ArrowUp:-42,PageDown:preview.clientHeight,PageUp:-preview.clientHeight}[event.key];
  if(amount!=null){event.preventDefault();preview.scrollTop+=amount;}
  else if(event.key==='Home'||event.key==='End'){
   event.preventDefault();preview.scrollTop=event.key==='Home'?0:preview.scrollHeight;
  }
 });
 update();
}
