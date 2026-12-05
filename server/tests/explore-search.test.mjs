import assert from 'node:assert/strict';
import test from 'node:test';
import {makeExploreSearch} from '../services/exploreSearch.mjs';

const result={Code:0,Data:{Items:[{Url:'https://www.zhihu.com/question/41/answer/42',Title:'照片备份',Summary:'这里只用于程序测试，不是真实知乎回答，后半段不应该被保存。'}]}};
test('same pending request is shared; cache avoids quota check and repeated searches',async()=>{
 const calls=[];
 const search=makeExploreSearch({request:async(path,p)=>{
  calls.push([path,p.params]);
  return path.endsWith('quota')?{Code:0,Data:[{APIID:'zhihu_search',RemainingQuota:4}]}:result;
 }});
 const [a,b]=await Promise.all([search('照片备份怎么做'),search('照片备份怎么做')]);
 assert.deepEqual(a,b);
 assert.deepEqual(a,await search('照片备份怎么做'));
 assert.equal(calls.length,2);
 assert.equal(a[0].sourceUrl,'https://www.zhihu.com/question/41');
 assert.equal(Array.from(a[0].answers[0].excerpt).length,20);
});
test('quota failure prevents a paid or unverified lookup',async()=>{
 const calls=[];
 const search=makeExploreSearch({request:async path=>{calls.push(path);return {Code:0,Data:[{APIID:'zhihu_search',RemainingQuota:0}]};}});
 await assert.rejects(search('长时间通勤怎么办'),{status:429});
 assert.deepEqual(calls,['/api/v1/quota']);
});

test('new offline samples require an explicit reviewed official source and no duplicates',async()=>{
 const {mergeReviewed}=await import('../../pipeline/merge-explore-sources.mjs');
 const searches=[{query:'照片备份',items:result.Data.Items}];
 const good={query:'照片备份',guide:'对照恢复策略',category:'tech',sourceUrls:['https://www.zhihu.com/question/41']};
 assert.equal(mergeReviewed({existing:[],searches,review:[good,good]}).length,1);
 assert.equal(mergeReviewed({existing:[],searches,review:[good],seenSources:['https://www.zhihu.com/question/41/answer/999']}).length,0);
 assert.throws(()=>mergeReviewed({existing:[],searches,review:[{...good,sourceUrls:['https://www.zhihu.com/question/91']}]}),/不在官方结果/);
});
