// Runtime-independent matching shared by the website and the Zhihu search adapter.
const concepts=[
 ['used-phone','二手手机','二手iphone','二手苹果手机','二手机','买旧手机','闲鱼手机','旧手机购买'],
 ['check-device','验机','验货','验手机','检查二手手机','检查二手','识别翻新'],
 ['battery','电池健康','电池寿命','换电池','电池老化','手机续航','手机电池'],
 ['phone-transfer','数据迁移','手机搬家','换机备份','手机换机','迁移聊天记录'],
 ['backup','备份照片','照片备份','照片视频备份','相册备份','照片怎么备份','家庭备份','素材备份','网盘还是硬盘','nas','冷备份'],
 ['rent','租房','出租屋','看房','租客','合租','签租约'],
 ['appliance','二手家电','置办家电','买家电','旧家电','出租屋家电'],
 ['clean','扫地机器人','洗地机','吸尘器','清扫设备','猫毛','家里打扫'],
 ['camera','手机拍视频','买相机','相机还是手机','拍vlog','拍摄设备','相机入门'],
 ['audio','收音','领夹麦','麦克风','录音设备'],
 ['edit','剪视频','视频剪辑','剪辑视频','剪片','后期剪辑','视频素材'],
 ['commute','上班通勤','通勤','骑车上班','地铁上班','上下班'],
 ['bike','自行车','公路车','骑行','骑车'],
 ['postgrad','考研','读研','研究生','读研深造','保研','考硕士'],
 ['abroad','出国','留学','国外','海外'],
 ['career','裸辞','转行','换工作','转岗','职业转型','换行业'],
 ['degree','读博','博士','硕博','硕士毕业'],
 ['cooking','做饭','下厨','厨具','锅具','厨房'],
 ['savings','记账','攒钱','预算管理','收支'],
 ['cat','养猫','猫毛','猫砂'],
 ['english','英语','学英文','练英文','英文口语'],
 ['used-computer','二手电脑','二手笔记本','买旧电脑','旧笔记本'],
 ['warranty','退换货','退款','网购退货','售后','网购纠纷'],
];
const generic=/应该|想知道|请问|有没有|有哪些|怎么样|是怎样|什么样|该怎么|怎么|如何|需不需要|需要|值不值得|值得|有必要|可以吗|好吗|好不好|哪一个|哪一种|哪个|什么|这种|那些|怎样|怎么选|我想|一个|买了|有什么|体验|经历|亲身|经验|知乎|问题|建议|是不是|到底/g;
export const questionText=value=>typeof value==='string'?value.normalize('NFKC').trim().replace(/\s+/g,' ').slice(0,160):'';
export const coreText=s=>questionText(s).toLowerCase().replace(generic,'').replace(/[^\p{L}\p{N}]/gu,'');
const bigrams=s=>new Set(Array.from(s).slice(0,-1).map((_,i)=>Array.from(s).slice(i,i+2).join('')));
const conceptNames=s=>new Set(concepts.filter(([, ...words])=>words.some(word=>s.includes(word))).map(([name])=>name));
const intersection=(a,b)=>[...a].filter(x=>b.has(x)).length;

export function questionAffinity(query,title) {
 const q=coreText(query), t=coreText(title);
 if(q.length<3 || t.length<3)return 0;
 if(q===t)return 12;
 const source=questionText(query).toLowerCase(), target=questionText(title).toLowerCase();
 const aq=conceptNames(source), at=conceptNames(target);
 const dot=intersection(aq,at);
 const important=[...aq].filter(tag=>!at.has(tag));
 const qg=bigrams(q),tg=bigrams(t),eq=intersection(qg,tg);
 const coverage=eq/Math.max(1,qg.size), density=eq/Math.max(1,Math.min(qg.size,tg.size));
 if (q.length>=4 && (t.includes(q) || t.length>=5 && q.includes(t)) && !important.length)
  return 8+Math.min(2,coverage);
 if(dot>=2 && dot/aq.size>=.67)return 6+dot+coverage;
 if(dot===1 && aq.size===1 && (coverage>=.32 || density>=.65))return 5+coverage+density;
 if(eq>=3 && coverage>=.58 && density>=.65 && important.length<2)return 4+coverage+density;
 return 0;
}
export function localMatches(query, catalog, limit=4) {
 if(!coreText(query) || coreText(query).length<3)return [];
 return catalog.flatMap(item=>{
  if(!(item.branches??[]).some(b=>(b.narrators??b.answers??[]).length))return [];
  const affinity=Math.max(...[item.title,...(Array.isArray(item.aliases)?item.aliases:[])].map(title=>questionAffinity(query,title)));
  return affinity>=5?[{item,affinity}]:[];
 }).sort((a,b)=>b.affinity-a.affinity || a.item.title.localeCompare(b.item.title,'zh-CN')).slice(0,limit).map(row=>row.item);
}

// Only resolve clearly referential follow-ups against a prior public topic.
export function contextualQuestion(value,about) {
 const text=questionText(value), base=questionText(about);
 if(!base || !text || !/^(?:那|然后|这样|这种|这个|接下来|还|如果是这样|那这种情况)/.test(text))return text;
 return questionText(text.replace(/^(?:如果是这样|接下来|然后|那)+/,'')+'（关于'+base.replace(/[？?。]$/,'')+'）');
}
