import assert from 'node:assert/strict';
import test from 'node:test';
import { splitQuestion, worldlineBuilder } from '../services/worldlineBuilder.mjs';

test('splitQuestion handles classic binary forks with context', () => {
  const pick = splitQuestion('普通一本大三，在国内读研还是出国读研？');
  assert.deepEqual(pick, {
    title: '在国内读研，还是出国读研？',
    choices: ['在国内读研', '出国读研'],
    context: '普通一本大三'
  });
});

test('splitQuestion handles natural comparative and yes/no phrasings', () => {
  const pair = splitQuestion('毕业后，大厂拼搏和考公进体制怎么选？');
  assert.deepEqual(pair.choices, ['大厂拼搏', '考公进体制']);
  assert.equal(pair.context, '毕业后');

  const yn = splitQuestion('30岁了，要不要裸辞转行？');
  assert.deepEqual(yn.choices, ['选择裸辞转行', '暂不裸辞转行']);
  assert.equal(yn.context, '30岁了');

  assert.equal(splitQuestion('太短'), null);
  assert.equal(splitQuestion('今天天气怎么样'), null);
});

test('worldlineBuilder verifies verbatim quotes and falls back gracefully without model quota', async () => {
  const fakeClient = {
    async search(query) {
      const side = query.includes('大厂') ? '大厂' : '考公';
      return [{
        Url: side === '大厂'
          ? 'https://www.zhihu.com/question/557847175/answer/1926425779564150993'
          : 'https://www.zhihu.com/question/2008671520495522709/answer/2009009425650824723',
        AuthorName: side === '大厂' ? '海千山千' : '曲误郎顾',
        ContentText: side === '大厂'
          ? '二零一六年暑假我拿到北京互联网大厂研发实习后留京转正，工作近八年攒下四百五十万存款。'
          : '我在武汉写了几年代码，2024年8月结清所有贷款之后，2025年顺利上岸家门口单位。'
      }];
    },
    async weave() {
      return {
        events: [
          { branch: 0, sourceId: '0-1', stage: '后来', quote: '工作近八年攒下四百五十万存款。', category: '亲历' },
          { branch: 1, sourceId: '1-1', stage: '后来', quote: '2025年顺利上岸家门口单位。', category: '亲历' },
          // Hypothetical quote must be rejected by usableQuote
          { branch: 0, sourceId: '0-1', stage: '适应期', quote: '如果当时没去大厂或许会后悔', category: '亲历' }
        ],
        followUp: '如果重来一次，你会先攒钱还是先求稳？'
      };
    }
  };

  const pick = splitQuestion('大厂拼搏还是考公进体制');
  const buildVerified = worldlineBuilder(fakeClient, () => true);
  const res = await buildVerified(pick, () => {});
  assert.equal(res.mode, 'zhida');
  assert.equal(res.incomplete, false);
  assert.equal(res.worldline.branches.length, 2);
  assert.equal(res.worldline.branches[0].narrators[0].scenes.length, 1);

  const buildFallback = worldlineBuilder(fakeClient, () => false);
  const fallback = await buildFallback(pick, () => {});
  assert.equal(fallback.mode, 'search');
  assert.equal(fallback.worldline.branches.length, 2);
});
