import { back, esc } from './common.js';
import { questionLink } from '../router.js';

const examples = ['比较在国内读研还是出国读研', '毕业后先找工作还是继续考研', '租房时和朋友合租还是自己住'];

export function customView(lead, { available, error, input }) {
  return `<div class="reading-wrap"><div class="crumb">${back}</div>
    <section class="reading-paper custom-panel">
      <h1>我的专属世界线</h1>
      <p class="premise">写下一个两难的选择，看看知乎过来人往这两条路走了多远。</p>
      <form id="custom-form">
        <label for="question">你的选择</label>
        <textarea name="question" id="question" maxlength="160" required rows="3" placeholder="比如：本科毕业后，在国内读研还是出国读研？">${esc(input)}</textarea>
        <p class="muted" id="search-privacy">问题将用于知乎检索和直答，请省略姓名、联系方式和具体住址。</p>
        <div class="timeline" aria-label="示范问题">${examples.map((example, i) => `<button class="secondary" data-example="${i}" type="button">${esc(example)}</button>`).join('')}</div>
        <button class="primary" type="submit" ${available === false ? 'disabled' : ''}>生成世界线</button>
      </form>
      <p class="muted" id="generation-status" role="status">${esc(error || (available === false ? '当前预览未连接实时服务。' : ''))}</p>
      <p><a class="back" href="${questionLink(lead.id)}">先看精选双世界线</a></p>
    </section>
  </div>`;
}
export function fillExample(form, index) {
  const field = form.elements.question;
  field.value = examples[index] ?? '';
  field.focus();
}
