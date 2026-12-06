import {readableTopic} from '../homeExploration.js';
import {esc} from './common.js';

const tracks=[
 {id:'choice', tone:'blue', side:-1, lane:-1, topic:['graduate-or-work',null,'考研还是工作？'],
  next:[['study','study-domestic-vs-abroad','study-domestic','考研后会遇到什么？'],['work','first-job-company',null,'工作后会遇到什么？']]},
 {id:'storage',tone:'jade',side:1,lane:-1,topic:['sample-storage',null,'照片存网盘还是上 NAS？'],
  next:[['backup','sample-photo-backup',null,'还需要独立备份吗？'],['recovery','source-p-1981438800732385366',null,'NAS 硬盘坏了怎么办？']]},
 {id:'phone',tone:'amber',side:-1,lane:1,topic:['sample-used-phone',null,'二手手机到手怎么验机？'],
  next:[['battery','sample-battery',null,'电池老化了怎么办？'],['transfer','sample-phone-transfer',null,'确认没问题，怎样迁移数据？']]},
 {id:'love',tone:'violet',side:1,lane:1,topic:['rel-next-starting',null,'喜欢一个人，要先开口吗？'],
  next:[['together','high-school-love','date-in-school','在一起以后会怎样？'],['waiting','high-school-love','wait-until-graduation','等到毕业再开口呢？']]},
];

export function knowledgeMapModel(catalog) {
 const nodes=[],edges=[];
 const add=(id,tone,kind,[topic,branch,title],desktop,mobile,parent=null)=>{
  const href=readableTopic(catalog,topic,branch);
  if(!href)return false;
  nodes.push({id,tone,kind,title,href,desktop,mobile,parent});
  return true;
 };
 for(const {id,tone,side,lane,topic,next} of tracks){
  if(!add(id,tone,'root',topic,[600+side*174,360+lane*108],[600+side*68,360+lane*140]))continue;
  edges.push({from:'center',to:id,tone,kind:'start'});
  next.forEach(([leaf,...entry],index)=>{
   const offset=index===0?-63:63;
   if(add(leaf,tone,'leaf',entry,[600+side*403,360+lane*108+offset],[600+side*321,360+lane*140+offset],id))
    edges.push({from:id,to:leaf,tone,kind:'follow'});
  });
 }
 for(const [from,to,label] of [
  ['transfer','backup','换手机时迁移数据，也可以顺手做一份独立照片备份。'],
  ['work','waiting','从校园进入职场时，生活地点和时间安排的变化，也会影响一段关系。'],
 ])if(nodes.some(node=>node.id===from)&&nodes.some(node=>node.id===to))
  edges.push({from,to,tone:'related',kind:'related',label});
 return {nodes,edges};
}

const center=[600,360];
function pathFor(edge,byId,layout){
 const a=byId.get(edge.from)?.[layout]??center;
 const b=byId.get(edge.to)[layout];
 if(edge.kind==='related'){
  const lift=edge.from==='transfer'?635:85;
  return `M${a[0]} ${a[1]} C${(a[0]+600)/2} ${lift} ${(b[0]+600)/2} ${lift} ${b[0]} ${b[1]}`;
 }
 const x=(a[0]+b[0])/2;
 return `M${a.join(' ')} C${x} ${a[1]} ${x} ${b[1]} ${b.join(' ')}`;
}

export function knowledgeWebView(catalog,portrait) {
 const {nodes,edges}=knowledgeMapModel(catalog);
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const svg=layout=>`<svg class="question-web-lines question-web-lines--${layout}" viewBox="0 0 1200 720" aria-hidden="true" focusable="false">${edges.map(edge=>
   `<path class="question-edge question-edge--${edge.kind} question-tone--${edge.tone}" data-from="${edge.from}" data-to="${edge.to}" d="${pathFor(edge,byId,layout)}">${edge.label?`<title>${esc(edge.label)}</title>`:''}</path>`).join('')}</svg>`;
 return `<div class="question-web" data-question-web>
   <div class="question-web-window" tabindex="0" role="region" aria-label="可拖动的知识网" aria-describedby="question-web-hint">
     <div class="question-web-world">${svg('desktop')}${svg('mobile')}
       <div class="question-web-kanshan" role="img" aria-label="刘看山">${portrait}</div>
       <nav class="question-web-links" aria-label="从这里继续追问">
         ${nodes.map(n=>`<a class="question-node question-node--${n.kind} question-tone--${n.tone}" data-node="${n.id}" style="--x:${n.desktop[0]}px;--y:${n.desktop[1]}px;--mx:${n.mobile[0]}px;--my:${n.mobile[1]}px" href="${esc(n.href)}"><span>${esc(n.title)}</span><span aria-hidden="true">›</span></a>`).join('')}
       </nav>
     </div>
   </div>
   <div class="question-web-tools"><span id="question-web-hint">拖动探索 <span aria-hidden="true">·</span> <span class="question-key question-key--solid">追问</span> <span class="question-key question-key--dashed">关联</span></span>
   <button type="button" class="question-web-center" data-web-center>回到刘看山</button></div>
 </div>`;
}
