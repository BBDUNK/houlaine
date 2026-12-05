import assert from 'node:assert/strict';
import test from 'node:test';
import {createKanshanMotion,renderCharacter,WORMHOLE_DURATION} from '../src/kanshanMotion.js';

function browser(){
  function control(){
    const events=new Map(),classes=new Set();
    const element={
      dataset:{},isConnected:true,attrs:{},
      style:{setProperty(k,v){this[k]=v;}},
      classList:{add:v=>classes.add(v),remove:v=>classes.delete(v),contains:v=>classes.has(v)},
      setAttribute(k,v){this.attrs[k]=v;},
      addEventListener(k,fn){events.set(k,fn);},
      removeEventListener(k,fn){if(events.get(k)===fn)events.delete(k);},
      event(k,data){events.get(k)?.(data);},
      focus(){ doc.activeElement=this; },
      remove(){this.isConnected=false;},
    };
    return element;
  }
  const doc=control();
  doc.documentElement=control();
  const panels=[];
  doc.body={append(el){panels.push(el);}};
  doc.createElement=()=>{
    const el=control(),skip=control(),cancel=control();
    el.querySelector=s=>s==='[data-wormhole-skip]'?skip:cancel;
    el.skip=skip;
    el.cancel=cancel;
    return el;
  };
  const media=control();
  const storage=new Map();
  const timers=new Map();
  let tid=1;
  const runtime=createKanshanMotion({document:doc,matchMedia:()=>media,storage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    setTimer:(fn,ms)=>{assert.equal(ms,WORMHOLE_DURATION);timers.set(tid,fn);return tid++;},
    clearTimer:id=>timers.delete(id),
  });
  return {doc,control,media,storage,timers,runtime,panels};
}
const target={ready:true,href:'#/answers/shenzhen',title:'深圳的 <真实> 原答'};

test('only a ready named application route can open a wormhole',()=>{
  const {runtime,panels,timers}=browser();
  const committed=[];
  const commit=href=>committed.push(href);
  for(const invalid of [{ready:false},{href:'https://example.net'},{href:'#//example.net'},{title:''}]){
    assert.equal(runtime.run({...target,...invalid,commit}),false);
  }
  assert.deepEqual(panels,[]);
  assert.equal(runtime.run({...target,commit}),true);
  assert.equal(runtime.run({...target,href:'#/w/replacement',commit}),true);
  assert.equal(panels.length,1);
  assert.doesNotMatch(panels[0].innerHTML,/<真实>/);
  assert.match(panels[0].innerHTML,/&lt;真实&gt;/);
  assert.deepEqual(committed,[]);
  const tick=[...timers.values()][0];
  tick();
  tick();
  panels[0].skip.event('click');
  assert.deepEqual(committed,[target.href]);
  assert.equal(panels[0].isConnected,false);
});

test('skip arrives once; staying or route cancellation never commits and focuses source if requested',()=>{
  const {runtime,panels,doc,timers,control}=browser();
  const anchor=control();
  const arrivals=[];
  const args={...target,anchor,commit:href=>arrivals.push(href)};
  runtime.run(args);
  assert.equal(doc.activeElement,panels[0].skip);
  assert.equal(anchor.classList.contains('kanshan-in-transit'),true);
  const stale=[...timers.values()][0];
  const escape={key:'Escape',preventDefault(){},stopPropagation(){}};
  doc.event('keydown',escape);
  assert.equal(doc.activeElement,anchor);
  assert.equal(anchor.classList.contains('kanshan-in-transit'),false);
  stale();
  assert.deepEqual(arrivals,[]);
  runtime.run(args);
  const skip=panels[1].skip;
  skip.event('click');
  skip.event('click');
  assert.deepEqual(arrivals,[target.href]);
  runtime.run(args);
  runtime.cancel();
  assert.equal(timers.size,0);
  assert.deepEqual(arrivals,[target.href]);
});

test('system reduced motion and the user preference skip decorative steps but not destinations',()=>{
  const {runtime,media,panels,doc,control,storage}=browser();
  const clicks=[];
  media.matches=true;
  runtime.run({...target,commit:href=>clicks.push(href)});
  assert.equal(panels.length,0);
  assert.equal(clicks.length,1);
  media.matches=false;
  const pref=control();
  runtime.bindPreference(pref);
  runtime.run({...target,commit:href=>clicks.push(href)});
  pref.event('click');
  assert.equal(panels[0].isConnected,false);
  assert.equal(clicks.length,2);
  assert.equal(pref.attrs['aria-pressed'],'false');
  assert.equal(doc.documentElement.dataset.kanshanMotion,'off');
  assert.equal([...storage.values()][0],'off');
  runtime.dispose();
  pref.event('click');
  assert.equal(doc.documentElement.dataset.kanshanMotion,'off');
});

test('a single route motion replaces the last one; overlay uses existing gear and static sprite',()=>{
  const {runtime,control}=browser();
  const element=control();
  const animations=[];
  element.animate=(frames,options)=>{
    const animation={frames,options,cancelled:false,cancel(){this.cancelled=true;}};
    animations.push(animation);
    return animation;
  };
  runtime.move(element,'hop');
  assert.equal(element.dataset.kanshanAction,'hop');
  runtime.move(element,'return');
  assert.equal(element.dataset.kanshanAction,'return');
  assert.equal(animations[0].cancelled,true);
  runtime.setEnabled(false);
  assert.equal(element.dataset.kanshanAction,undefined);
  assert.equal(animations[1].cancelled,true);
  assert.equal(runtime.move(element,'hop'),null);
  const figure=renderCharacter({childhood:'city-childhood',fork:'first-job'},'wormhole');
  assert.match(figure,/kanshan-portrait\.webp/);
  assert.match(figure,/data-style="city-childhood"/);
  assert.match(figure,/data-style="first-job"/);
  assert.doesNotMatch(figure,/\.gif/);
});
