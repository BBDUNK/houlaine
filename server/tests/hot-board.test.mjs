import test from 'node:test';
import assert from 'node:assert/strict';
import { api } from '../routes/api.mjs';

test('the live hot board returns an official capture timestamp and caches a sanitized list', async()=>{
 let requests=0;
 const handler=api({async hot(){
   requests++;
   return [
     {Title:'知乎题目',Url:'https://www.zhihu.com/question/123?tracking=removed'},
     {Title:'非题目',Url:'https://www.zhihu.com/news'},
     {Title:'不是知乎',Url:'https://test.example/question/7'},
   ];
 }},{});
 async function get(){
   let status,data;
   const res={writeHead(v){status=v;},end(body){data=JSON.parse(body);}};
   await handler({method:'GET'},res,'/api/hot-forks');
   assert.equal(status,200);
   return data;
 }
 const first=await get(), second=await get();
 assert.ok(Number.isFinite(Date.parse(first.asOf)));
 assert.deepEqual(first.items,[{title:'知乎题目',sourceUrl:'https://www.zhihu.com/question/123',rank:1}]);
 assert.deepEqual(first,second);
 assert.equal(requests,1);
});
