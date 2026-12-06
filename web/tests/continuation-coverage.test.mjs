import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sourceFamily,asExploreCollections} from '../../shared/explore-sources.mjs';
import {makeCatalog} from '../src/discovery.js';
import {recommendedQuestions} from '../src/relatedQuestions.js';
import {answerEvidence, evidenceContinuations, evidenceReason} from '../src/relatedEvidence.js';
import {verifiedNextQuestions} from '../src/views/worldlineView.js';
import {networkContext} from '../src/network.js';
import {parseHash} from '../src/router.js';
import {forReading} from '../src/store.js';
import {hotGroups} from '../src/zhihuEditions.js';

const load=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const groups=load('explore-archive').groups;
const guides=load('archive-reading-guides');
const romance=load('relationship-exploration').collections;
const edition=load('zhihu-edition');
const catalog=makeCatalog(load('worldlines').worldlines.map(forReading),[
 ...load('answer-collections').collections,...edition.collections,...load('knowledge-samples').collections,
 ...asExploreCollections(groups,{guides}),...romance,...hotGroups(load('hot-snapshot'),edition.hotAnswers),
]);
const networkRows=['shenzhen','commute','housing','schooling'].map(id=>{
 const galaxy=networkContext({id}).galaxy;
 return {id:'network:'+id,title:galaxy.title,branches:[{id,answers:galaxy.people}]};
});
const all=[...catalog,...networkRows];
const map=new Map(all.map(topic=>[topic.id,topic]));
const answers=(item,branch)=>item.branches.flatMap(b=>!branch||b.id===branch?(b.narrators??b.answers).map(p=>[b,p]):[]);
const options=(topic,branch,person,trail)=>{
 if(!topic.id.startsWith('network:'))return recommendedQuestions(topic,person,branch,catalog,trail,verifiedNextQuestions(topic,person,catalog));
 const context=networkContext({id:branch.id,person:person.id});
 const old=context.following.filter(x=>!trail.includes('network:'+x.id)).map(x=>({href:'#/network/'+x.id}));
 return [...old,...recommendedQuestions(topic,person,null,catalog,trail,[],{max:old.length?3:4})];
};
test('every public answer is checked for valid, distinct next destinations',()=>{
 let checked=0;
 for(const topic of all) for(const [branch,person] of answers(topic)){
  const choices=options(topic,branch,person,[]);
  const destinations=choices.map(choice=>{
   const route=parseHash(choice.href);
   assert.ok(choice.reason || route.page==='network', choice.href);
   const id=route.page==='network'?'network:'+route.id:route.id;
   const destination=map.get(id);
   assert.ok(destination && !destination.isHot && id!==topic.id, choice.href);
   assert.ok(answers(destination,route.branch).length,choice.href);
   return id;
  });
  assert.equal(new Set(destinations).size,destinations.length);
  checked++;
 }
 assert.ok(checked>=560);
});
test('career-break follow-ups match the selected answer and its recorded stage',()=>{
 const topic=map.get('career-break');
 const continuing=(name)=>answers(topic).find(([,p])=>p.author===name);
 const sheep=options(topic,...continuing('羊迪'),[]);
 const materials=options(topic,...continuing('吴敌Materials'),[]);
 const mouse=options(topic,...continuing('米老鼠'),[]);
 const ids=choices=>choices.map(choice=>parseHash(choice.href).id);
 assert.deepEqual(ids(sheep),['source-2047789930378683464','edition-career-gap']);
 assert.match(sheep[0].reason,/地产跨到广告公司/);
 assert.match(sheep[1].reason,/持续加班/);
 assert.deepEqual(ids(materials),['sample-adult-study']);
 assert.match(materials[0].reason,/备考时注意力和体力跟不上/);
 assert.deepEqual(ids(mouse),['source-639345718']);
 const answer={title:'上一份工作',summary:'第一份工作在大厂。\n\n从澳大利亚回来后跨到广告公司做策划，但持续加班，又辞了。'};
 const general=recommendedQuestions(topic,answer,null,catalog);
 assert.deepEqual(ids(general),['source-2047789930378683464']);
 assert.ok(general.every(choice=>/答主写到「/.test(choice.reason)));
});
test('expanded editorial guides cover every archived topic with at least two substantial paragraphs',()=>{
 assert.deepEqual(Object.keys(guides).sort(),groups.map(row=>row.id).sort());
 for(const guide of Object.values(guides))assert.ok(guide.length>=2&&guide.join('').length>=120);
 const item=catalog.find(row=>row.id==='source-p-648303441');
 assert.equal(item.branches[0].answers[0].summary.split('\n\n').length,3);
});
test('romance guides are source-backed with tested alternate paths and valid private-free links',()=>{
 assert.equal(romance.length,15);
 const cards=romance.flatMap(item=>item.branches[0].answers);
 assert.equal(cards.length,43);
 assert.equal(cards.filter(answer=>answer.sourceKind==='zhihu-search').length,19);
 assert.equal(new Set(cards.map(answer=>answer.url)).size,43);
 for(const card of cards){
  assert.ok(sourceFamily(card.url));
  assert.ok(card.summary.split('\n\n').length>=2);
  assert.ok((card.nextLinks??[]).every(link=>map.has(link.to)&&link.reason));
 }
 const split=map.get('rel-next-disagreement');
 const repair=answers(split).find(([,p])=>p.author==='心泉心理咨询');
 const breakup=answers(split).find(([,p])=>p.author==='芊小桌儿');
 assert.equal(parseHash(options(split,...repair,[])[0].href).id,'rel-next-try-again');
 assert.equal(parseHash(options(split,...breakup,[])[0].href).id,'rel-next-breakup');
});

test('the two used-phone readers get distinct source-backed continuations', () => {
 const topic=map.get('sample-used-phone');
 const branch=topic.branches[0];
 const fruit=branch.answers.find(person=>person.author==='果农小明');
 const fang=branch.answers.find(person=>person.author==='老方');
 const follow=(person,visited=[])=>recommendedQuestions(topic,person,branch,catalog,visited);
 const ids=choices=>choices.map(choice=>parseHash(choice.href).id);
 const fruitChoices=follow(fruit);
 const fangChoices=follow(fang);
 assert.deepEqual(ids(fruitChoices),['sample-battery','sample-refurbished-computer']);
 assert.deepEqual(ids(fangChoices),['sample-consumer-warranty','source-p-2099096120429392934']);
 assert.match(fruit.summary,/改健康数字、换电/);
 assert.match(fruitChoices[0].reason,/电池健康数字被改/);
 assert.match(fruit.summary,/序列号.*序列号/);
 assert.match(fruitChoices[1].reason,/序列号、检查激活锁/);
 assert.match(fang.summary,/沟通、报价、付款、描述截图/);
 assert.match(fangChoices[0].reason,/商品描述、沟通和付款记录/);
 assert.match(fang.summary,/从拆快递开始录完整开箱视频/);
 assert.match(fangChoices[1].reason,/从拆开快递开始连续录像/);
 assert.deepEqual(ids(follow(fruit,['sample-battery'])),['sample-refurbished-computer']);
 assert.deepEqual(follow(fang,ids(fangChoices)),[]);
 const other=follow(branch.answers[0]);
 assert.equal(ids(other)[0],'sample-refurbished-computer');
 assert.match(other[0].reason,/序列号/);
});

test('an expected child connects to arranging care instead of deciding on children',()=>{
 const topic=map.get('edition-career-gap');
 const [branch,person]=answers(topic).find(([,p])=>p.author==='广州的裸辞life');
 const follow=options(topic,branch,person,[]);
 const ids=follow.map(choice=>parseHash(choice.href).id);
 assert.ok(ids.includes('family-care'));
 assert.ok(!ids.includes('rel-dink-vs-children'));
});
test('a reviewed phone follow-up can still continue forward without repeating the origin',()=>{
 const origin=map.get('sample-used-phone');
 const [branch,fruit]=answers(origin).find(([,p])=>p.author==='果农小明');
 const first=parseHash(options(origin,branch,fruit,[])[0].href);
 const battery=map.get(first.id);
 const [batteryBranch,person]=answers(battery,first.branch).find(([,p])=>p.author==='伽利不略');
 const next=options(battery,batteryBranch,person,[origin.id]);
 assert.ok(next.some(choice=>parseHash(choice.href).id==='sample-phone-transfer'));
 assert.ok(!next.some(choice=>parseHash(choice.href).id===origin.id));
});

test('shared topic links and isolated keywords cannot create a follow-up',()=>{
 const topic=map.get('career-break');
 const prior={...topic,links:[{to:'first-job-company',reason:'工作选择'}]};
 const person={title:'暂停工作后去旅行',summary:'回来后开始按自己的节奏生活，偶尔和在大厂加班的朋友聊天。'};
 assert.deepEqual(recommendedQuestions(prior,person,null,catalog),[]);
});

test('new archive continuations use the selected author excerpt, not the shared guide',()=>{
 const target=map.get('source-614409286');
 const item={id:'archive-example',category:'city',title:'在外工作那些事',readingMode:'archive'};
 const parents={excerpt:'父母生病后，我每次都抽空陪诊。',summary:'换手机时拍照并迁移相册。'};
 const other={excerpt:'最近喜欢周末看电影。',summary:parents.summary};
 item.branches=[{id:'discussion',answers:[parents,other]}];
 const expected=answerEvidence(parents,item);
 assert.equal(expected[0].label,'知乎摘录');
 assert.equal(expected[0].text,parents.excerpt);
 const matches=evidenceContinuations(item,parents,new Map([[target.id,target]]),'');
 assert.equal(matches[0].id,target.id);
 assert.ok(evidenceReason(matches[0]).includes(parents.excerpt));
 assert.deepEqual(evidenceContinuations(item,other,new Map([[target.id,target]]),''),[]);
});

test('existing questions are matched using actual answer wording and the current life stage',()=>{
 const topic=map.get('family-care');
 const [branch,person]=answers(topic).find(([,p])=>p.author==='妤妈养育');
 const choices=options(topic,branch,person,[]);
 assert.equal(parseHash(choices[0].href).id,'edition-career-gap');
 const quote=choices[0].reason.match(/「([^」]+)」/u)?.[1];
 assert.ok(quote && person.summary.includes(quote),choices[0].reason);
 const [otherBranch,caregiver]=answers(topic).find(([,p])=>p.author==='西瓜麻麻');
 const other=options(topic,otherBranch,caregiver,[]);
 assert.ok(other.every(choice=>parseHash(choice.href).id!=='edition-county-return'));
});

test('a masters thesis with a direction leads to the graduation decision for this author',()=>{
 const topic=map.get('study-domestic-vs-abroad');
 const [branch,person]=answers(topic).find(([,p])=>p.author==='风很念旧');
 const choices=options(topic,branch,person,[]);
 assert.equal(parseHash(choices[0].href).id,'univ-phd-vs-work');
 const quote=choices[0].reason.match(/「([^」]+)」/u)?.[1];
 assert.ok(quote && person.scenes.at(-1).text.includes(quote));
 assert.match(choices[0].reason,/读博.*就业/);
 assert.ok(!options(topic,branch,person,['univ-phd-vs-work','edition-postgrad-next']).some(choice=>/硕士毕业/.test(choice.title)));
});

test('a retrospective masters account can continue to graduation even without a reported outcome',()=>{
 const topic=map.get('study-domestic-vs-abroad');
 const [branch,person]=answers(topic).find(([,p])=>p.author==='钟无艳');
 const choices=options(topic,branch,person,[]);
 assert.equal(parseHash(choices[0].href).id,'univ-phd-vs-work');
 assert.match(choices[0].reason,/答主经历整理「回顾读研体验时/);
 const [otherBranch,exited]=answers(topic).find(([,p])=>p.author==='德语森林研习社');
 assert.ok(options(topic,otherBranch,exited,[]).every(choice=>!/硕士毕业/.test(choice.title)));
 const early={summary:'我现在读研一，硕士期间读专业书和翻论文。学习怎么做实验，暂时还没考虑毕业后的事。'};
 const next=options(topic,branch,early,[]);
 assert.deepEqual(next.map(choice=>parseHash(choice.href).id),['univ-phd-vs-work','source-661361999']);
 assert.ok(next.every(choice=>choice.reason.includes('我现在读研一')));
});

test('common topics get a grounded comparison and ignore a bare title or a visited destination',()=>{
 const topic=map.get('sample-balcony');
 const [branch,person]=answers(topic).find(([,p])=>p.author==='若艾蓠');
 const choices=options(topic,branch,person,[]);
 const next=choices.find(choice=>parseHash(choice.href).id==='edition-balcony-growing');
 assert.ok(next);
 assert.match(next.reason,/种菜土|浇水|番茄|盆土/);
 assert.ok(!options(topic,branch,person,['edition-balcony-growing']).some(choice=>choice.href===next.href));
 assert.deepEqual(options(topic,branch,{title:'阳台种菜',summary:'我现在在读历史书，还没想好接下来做什么。'},[]),[]);
});

test('doctoral exit connects to employment and product validation ahead of old degree decisions',()=>{
 const topic=map.get('grad-four-paths');
 const [branch,person]=answers(topic).find(([,p])=>p.author==='风清云');
 const choices=options(topic,branch,person,[]);
 const paths=choices.map(choice=>parseHash(choice.href));
 assert.deepEqual(paths.map(path=>path.id),['edition-career-gap','source-2047789930378683464','career-freelance-entrepreneur']);
 assert.equal(paths[2].branch,'solo-indie');
 assert.match(choices[0].reason,/工作因八月无法拿到双证被直接取消/);
 assert.match(choices[1].reason,/盲审.*过关/);
});

test('a faculty path compares employment after a masters while peer choices do not change the selected stage',()=>{
 const topic=map.get('grad-four-paths');
 const [branch,person]=answers(topic).find(([,p])=>p.author==='Kana Nagato');
 const choices=options(topic,branch,person,[]);
 assert.deepEqual(choices.map(choice=>[parseHash(choice.href).id,parseHash(choice.href).branch]),[['univ-phd-vs-work','master-work']]);
 assert.match(choices[0].reason,/科研与教学并行/);
 const other={summary:'我只是打算考研，还没开始读。身边有人已经博士毕业，不知道自己是否要继续。'};
 assert.ok(options(topic,branch,other,[]).every(choice=>!/博士之后|硕士毕业/.test(choice.title)));
});

test('stage filtering also applies to verified recommendations and prevents backwards jumps',()=>{
 const topic=map.get('grad-four-paths');
 const [branch,person]=answers(topic).find(([,p])=>p.author==='风清云');
 const early={id:'graduate-or-work',reason:'本科毕业去向'};
 const masters={id:'univ-phd-vs-work',reason:'硕士毕业去向'};
 const choices=recommendedQuestions(topic,person,branch,catalog,[],[early,masters]);
 assert.ok(choices.length);
 assert.ok(choices.every(choice=>![early.id,masters.id].includes(parseHash(choice.href).id)));
});
