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
 const add=(id,tone,kind,[topic,branch,title],angle,parent=null)=>{
  const href=readableTopic(catalog,topic,branch);
  if(!href)return false;
  nodes.push({id,tone,kind,title,href,angle,parent});
  return true;
 };
 for(const {id,tone,side,lane,topic,next} of tracks){
  const angle=(side===1?lane*44:180-lane*44)*Math.PI/180;
  if(!add(id,tone,'root',topic,angle))continue;
  edges.push({from:'center',to:id,tone,kind:'start'});
  next.forEach(([leaf,...entry],index)=>{
   const offset=(index===0?-1:1)*side*.34;
   if(add(leaf,tone,'leaf',entry,angle+offset,id))edges.push({from:id,to:leaf,tone,kind:'follow'});
  });
 }
 for(const [from,to,label] of [
  ['study','work','继续深造与直接工作，是毕业之后的两条不同路线。'],
  ['study','waiting','继续升学可能让两人身处不同城市，也会改变毕业后联系的方式。'],
  ['work','waiting','从校园进入职场时，生活地点和时间安排都会变化。'],
  ['together','waiting','同一段感情，可以对照现在开始与毕业后再说的不同经历。'],
  ['battery','transfer','如果决定换机而不是换电池，就可以继续看怎样迁移数据。'],
  ['transfer','backup','迁移数据之后，可以顺手做一份独立照片备份。'],
  ['transfer','recovery','迁移或恢复之前保留一份未动过的副本，可以避免重复损失。'],
  ['backup','recovery','有独立备份时，单块硬盘故障不至于只剩数据恢复一条路。'],
 ])if(nodes.some(node=>node.id===from)&&nodes.some(node=>node.id===to))
  edges.push({from,to,tone:'related',kind:'related',label});
 return {nodes,edges};
}

export function knowledgeWebView(catalog,portrait) {
 const {nodes,edges}=knowledgeMapModel(catalog);
 return `<div class="question-web" data-question-web>
   <div class="question-web-window" tabindex="0" role="region" aria-label="可旋转的知识网" aria-describedby="question-web-hint">
     <div class="question-web-world">
       <svg class="question-web-lines" aria-hidden="true" focusable="false">
        <g class="question-spirals"><path/><path/><path/></g>
        ${edges.map(edge=>`<path class="question-edge question-edge--${edge.kind} question-tone--${edge.tone}" data-from="${edge.from}" data-to="${edge.to}">${edge.label?`<title>${esc(edge.label)}</title>`:''}</path>`).join('')}
       </svg>
       <div class="question-web-kanshan" role="img" aria-label="刘看山">${portrait}</div>
       <nav class="question-web-links" aria-label="从这里继续追问">
         ${nodes.map(n=>`<a class="question-node question-node--${n.kind} question-tone--${n.tone}" data-node="${n.id}" data-angle="${n.angle}" href="${esc(n.href)}"><span>${esc(n.title)}</span><span aria-hidden="true">›</span></a>`).join('')}
       </nav>
     </div>
   </div>
   <div class="question-web-tools"><span id="question-web-hint">拖动旋转 <span aria-hidden="true">·</span> <span class="question-key question-key--solid">追问</span> <span class="question-key question-key--dashed">关联</span></span>
   <span class="question-web-controls">
    <button type="button" class="question-web-center" data-web-spin aria-pressed="true">自动转动</button>
    <button type="button" class="question-web-center" data-web-center>复位</button>
   </span></div>
 </div>`;
}
