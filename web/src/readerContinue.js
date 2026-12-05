import {sourceRef} from '../../shared/ask-schema.mjs';
import {contextualQuestion} from '../../shared/question-match.mjs';
import {attachCarry,carryFor,choicesFrom,continuationLink,liveRequestContext,readerHref} from './exploration.js';
import {parseHash} from './router.js';

export function previousTopics(flight) {
 const current=flight.stops.findIndex(s=>s.href===flight.trailCursor);
 return [...new Set(flight.stops.slice(0,current+1).map(s=>s.id))];
}

export function verifiedNext(catalog,carry,item,visited) {
 if(!item || visited.includes(item.id) || item.id===carry.origin.item.id)return null;
 const match=carryFor(catalog,item,carry.origin.item.id,carry.origin.person.id);
 if(!match)return null;
 const next=match.edge.target;
 // Results may alias an already visited Zhihu question under a different internal ID.
 const ref=sourceRef(next.source);
 if(carry.excludeUrls.includes(ref?.questionUrl??ref?.url))return null;
 return attachCarry(readerHref(next),carry.origin.item.id,carry.origin.person.id);
}

export function createReaderContinue({getCatalog,getFlight,hash,search,importSample,onRateLimit,cooldown,enter}) {
 let current=null;
 const idleText='前往下一个问题';
 function display(state,text,busy=false){
   if(!state)return;
   const {panel}=state;
   const button=panel.querySelector('[data-action="reader-continue"]');
   button.disabled=busy;
   button.textContent=busy?'正在找下一站…':text?'再找一次':idleText;
   panel.querySelector('[data-action="reader-stay"]').hidden=!busy;
   const status=panel.querySelector('[data-reader-status]');
   status.hidden=!text;
   status.textContent=text;
 }
 function stop(visible=false){
   if(!current)return;
   clearTimeout(current.wait);
   current.wait=null;
   current.request?.abort();
   current.request=null;
   current.used=true;
   if(visible)display(current,'已停在这篇回答。');
 }
 function bind(panel) {
   stop();
   if(!panel){current=null;return;}
   current={panel,href:hash(),used:false,y:window.scrollY,armedAt:performance.now()+300,wait:null,request:null};
   const route=parseHash(current.href);
   const carry=liveRequestContext(getCatalog(),getFlight(),route.id,route.person);
   if(!carry){
     current.used=true;
     const ask=panel.querySelector('[data-reader-manual]');
     const item=getCatalog().find(x=>x.id===route.id);
     if(item){ask.href=continuationLink(item,null,route.branch);ask.hidden=false;}
     panel.querySelector('[data-action="reader-continue"]').hidden=true;
   }
   if(route.after&&carry)current.wait=setTimeout(()=>start(),1200);
 }
 function scroll(){
   const state=current;
   if(!state||state.used||state.href!==hash()||performance.now()<state.armedAt)return;
   const y=window.scrollY;
   const down=y>state.y;
   state.y=y;
   const rect=state.panel.getBoundingClientRect();
   if(rect.top>window.innerHeight-100){
     clearTimeout(state.wait);state.wait=null;return;
   }
   if(!down||state.wait||rect.bottom<0)return;
   state.wait=setTimeout(()=>{
     if(current===state&&state.panel.getBoundingClientRect().top<=window.innerHeight-100&&document.visibilityState==='visible')void start();
     state.wait=null;
   },1600);
 }
 function showSources(panel,rows) {
   const list=panel.querySelector('[data-reader-sources]');
   list.replaceChildren();
   for(const row of rows.slice(0,3)){
     const ref=sourceRef(row?.url);
     if(!ref)continue;
     const li=document.createElement('li'),a=document.createElement('a');
     a.href=ref.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=row.title||'知乎原文';
     li.append(a);list.append(li);
   }
   list.hidden=!list.childElementCount;
 }
 async function start(manual=false){
   const state=current;
   if(!state||state.href!==hash()||state.request||(!manual&&state.used))return;
   const route=parseHash(state.href);
   const flight=getFlight();
   const carry=liveRequestContext(getCatalog(),flight,route.id,route.person);
   if(!carry)return;
   const prior=previousTopics(flight);
   const verified=choicesFrom(carry.origin.item,carry.origin.person,getCatalog(),prior)[0];
   const prompt=carry.state.nextQuestion||'在这种处境下，其他人遇到过什么问题？';
   const query=contextualQuestion(prompt,carry.state.end);
   const request=new AbortController();
   const timer=setTimeout(()=>request.abort(),72000);
   clearTimeout(state.wait);
   state.used=true;
   state.request=request;
   const valid=()=>current===state&&state.request===request&&hash()===state.href;
   const button=state.panel.querySelector('[data-action="reader-continue"]');
   const manualLink=state.panel.querySelector('[data-reader-manual]');
   manualLink.href=continuationLink(carry.origin.item,carry.origin.person,carry.origin.branch.id,carry.state.nextQuestion);
   manualLink.hidden=true;
   showSources(state.panel,[]);
   display(state,'正在知乎找有相近经历的回答，可以随时停下。',true);
   let remoteHref=null,error=null,sources=[];
   try{
     if(!cooldown()){
       const params={excludeUrls:carry.excludeUrls,endState:carry.state.end};
       let result=await search(query,request.signal,{...params,mode:'sources'});
       if(!valid())return;
       sources=result.sources??[];
       if(result.status==='sources'&&result.reason==='analysis-deferred'){
         result=await search(query,request.signal,params);
         if(!valid())return;
         sources=result.sources??sources;
       }
       if(result.status==='created'){
         const item=importSample(result.sample);
         remoteHref=verifiedNext(getCatalog(),carry,item,prior);
         if(!remoteHref) sources=[{url:item.sourceUrl,title:item.title},...sources];
       }
     }
   }catch(e){
     if(!valid())return;
     error=e;onRateLimit(e,String(e.message));
   }finally{
     clearTimeout(timer);
   }
   if(!valid())return;
   state.request=null;
   const next=remoteHref??verified?.href;
   if(next){
     display(state,remoteHref?'找到了相近的知乎回答。':'使用已有核实的知乎回答继续。');
     enter(next,button);
   } else {
     display(state,error?.status===429?'知乎暂时限流，先留在这一篇。':error?'这次没能查到下一站，先留在这一篇。':'没找到能可靠接上的下一问，先留在这一篇。');
     showSources(state.panel,sources);
     manualLink.hidden=false;
   }
 }
 return {bind,stop,scroll,start};
}
