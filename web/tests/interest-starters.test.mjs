import assert from 'node:assert/strict';
import test from 'node:test';
import {interestStarters} from '../src/interestStarters.js';
import {journeyEntryView,journeyView} from '../src/views/journeyView.js';
import {askView} from '../src/views/askView.js';

test('homepage offers direct real search and resumes the saved profile',()=>{
 const html=journeyEntryView();
 assert.ok(html.includes('去知乎找答案'));
 assert.ok(html.indexOf('了解自己可能遇到的问题')>html.indexOf('journey-entry-stage'));
 assert.match(html,/#\/setup/);
 assert.match(journeyEntryView({done:true}),/href="#\/journey">了解自己/);
 assert.doesNotMatch(html,/报告|浏览已有问题/);
});
test('age, upbringing and current situation determine local prompts without exposing profile fields',()=>{
 const a=interestStarters({age:'18-24',childhood:'rural',fork:'first-job'});
 const b=interestStarters({age:'18-24',childhood:'city-childhood',fork:'first-job'});
 const c=interestStarters({age:'25-plus',childhood:'city-childhood',fork:'career-change'});
 assert.notDeepEqual(a,b);
 assert.ok(a.some(q=>q.includes('毕业')));
 assert.ok(c.some(q=>q.includes('转行')));
 assert.ok(c.every(q=>!q.includes('大学毕业')));
 assert.deepEqual(interestStarters({age:'25-plus',childhood:'city-childhood',fork:'first-job'}),[]);
 assert.match(interestStarters({age:'under-18',childhood:'moving-childhood',fork:'new-environment'})[0],/转学/);
 const page=journeyView({selections:{age:'25-plus',childhood:'city-childhood',fork:'career-change'}});
 assert.equal([...page.matchAll(/data-start-query=/g)].length,c.length);
 assert.match(page,/href="#\/ask" data-start-query=/);
 assert.doesNotMatch(page,/一键看样本|city-childhood|25-plus|上次留下/);
});
test('a limited request shows user-visible retry timing and keeps the question available',()=>{
 const out=askView({phase:'error',live:true,error:'知乎暂时限流',retrySeconds:6,input:'二手手机怎么验机？'});
 assert.match(out,/id="ask-submit" class="primary" type="submit" disabled>等 6 秒再查/);
 assert.match(out,/二手手机怎么验机？/);
 assert.doesNotMatch(out,/去知乎提问/);
});
