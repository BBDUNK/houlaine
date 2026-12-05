import { productName } from '../brand.js';
import { comparisonLink } from '../router.js';
import { esc } from './common.js';
import { companionFigure } from './companionView.js';
import { planetFor, planetVisual } from '../planets.js';

const examples = [
  '毕业后去大厂还是考公进体制',
  '大厂拼搏和考公进体制怎么选？',
  '30岁了，要不要裸辞转行？',
];

export function customView(lead, { available, error, input }, selections) {
  const count = lead.routes.length;
  return `<div class="custom-page">
    <header class="page-head"><div><h1>问问「${productName}」：你站在哪个路口？</h1><p>支持自然语言提问（如「A 还是 B」「A 和 B 怎么选」「要不要做某事」），看看走过这些路的知乎答主后来怎样。</p></div></header>
    <div class="custom-layout">
      <section class="custom-panel surface">
        <form id="custom-form">
          <label class="field">你的选择
            <textarea name="question" maxlength="160" required rows="3" placeholder="例如：本科毕业后，直接工作还是继续考研？" aria-describedby="question-privacy">${esc(input)}</textarea>
          </label>
          <p id="question-privacy" class="filter-note">问题会发送给知乎检索与直答。请省略姓名、联系方式等个人信息。</p>
          <div class="example-pills" aria-label="示例问题">${examples.map((example, i) =>
            `<button type="button" class="secondary" data-example="${i}">${esc(example)}</button>`).join('')}</div>
          <div class="button-row">
            <button class="primary" type="submit" ${available === true ? '' : 'disabled'}>生成世界线 <span aria-hidden="true">→</span></button>
            <button type="button" class="secondary" data-action="custom-replay" ${available === false ? '' : 'hidden'}>▶ 回放真实生成演示</button>
            <button type="button" class="secondary" data-action="custom-cancel" hidden>取消</button>
            <button type="button" class="text-button" data-action="custom-check" ${available === false ? '' : 'hidden'}>重新连接</button>
          </div>
          <div class="signal-progress" aria-hidden="true"></div>
          <p id="generation-status" class="generation-status" role="status">${esc(error || (available === false ? '当前为离线演示模式，可点击「回放真实生成演示」体验完整生成流程，或先看精选星系。' : available === null ? '正在检查知乎连接…' : ''))}</p>
        </form>
      </section>
      <aside class="custom-sample star-field">
        <div class="custom-orbits course-tone-0" data-flight-map="custom-preview" aria-hidden="true">
          <canvas class="course-canvas" data-course-lines></canvas>
          <div class="custom-companion course-layer" data-course-origin>${companionFigure(selections, 'sample')}</div>
          <div class="sample-planet course-layer" data-course="preview" data-course-active>${planetVisual(planetFor(lead, lead.routes[0]), { size: 'card' })}</div>
        </div>
        <div><h2>先看旗舰${count >= 3 ? count + '线' : '精选'}</h2><p>${esc(lead.title)}</p><a class="back" href="${comparisonLink(lead)}">打开${count >= 3 ? count + '线' : '双线'}历程 →</a></div>
      </aside>
    </div>
  </div>`;
}

export function fillExample(form, index) {
  const field = form.elements.question;
  field.value = examples[index] ?? '';
  field.focus();
}
