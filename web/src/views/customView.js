import { comparisonLink, orbitLink } from '../router.js';
import { esc } from './common.js';
import { companionFigure } from './companionView.js';
import { planetFor, planetVisual } from '../planets.js';

const examples = [
  '毕业后去大厂还是考公进体制',
  '留在深圳，还是回老家工作？',
  '30岁了，要不要裸辞转行？',
];

function localResults(search) {
  if (!search) return '';
  return `<section class="local-results" aria-labelledby="local-title">
    <h2 id="local-title" tabindex="-1">${search.items.length ? '与这个问题相关的经历' : '暂时没有找到相关经历'}</h2>
    <p>在本站收录中搜索「${esc(search.query)}」</p>
    ${search.items.length ? `<ul>${search.items.map(item =>
      `<li><a class="back" href="${esc(item.format === 'story' ? comparisonLink(item) : orbitLink(item))}">${esc(item.title)} →</a></li>`
    ).join('')}</ul>` : '<p>试试具体的地名、专业或职业，也可以<a class="back" href="#/plaza">浏览全部问题</a>。</p>'}
  </section>`;
}

export function customView(lead, { input, search }, selections) {
  const count = lead.routes.length;
  return `<div class="custom-page">
    <header class="page-head"><div><h1>你站在哪个路口？</h1><p>写下你正在犹豫的选择，找一段与你有关的亲历故事。</p></div></header>
    <div class="custom-layout">
      <section class="custom-panel surface">
        <form id="custom-form">
          <label class="field">你的选择
            <textarea name="question" maxlength="160" required rows="3" placeholder="例如：本科毕业后，直接工作还是继续考研？" aria-describedby="question-privacy">${esc(input)}</textarea>
          </label>
          <p id="question-privacy" class="filter-note">正在检查可用的查询方式…</p>
          <div class="example-pills" aria-label="示例问题">${examples.map((example, i) =>
            `<button type="button" class="secondary" data-example="${i}">${esc(example)}</button>`).join('')}</div>
          <div class="button-row">
            <button class="primary" type="submit" disabled>正在连接…</button>
            <button type="button" class="secondary" data-action="custom-cancel" hidden>取消</button>
            <button type="button" class="text-button" data-action="custom-check" hidden>重新连接</button>
          </div>
          <div class="signal-progress" aria-hidden="true"></div>
          <p id="generation-status" class="generation-status" role="status"></p>
        </form>
        ${localResults(search)}
      </section>
      <aside class="custom-sample star-field">
        <div class="custom-orbits course-tone-0" data-flight-map="custom-preview" aria-hidden="true">
          <canvas class="course-canvas" data-course-lines></canvas>
          <div class="custom-companion course-layer" data-course-origin>${companionFigure(selections, 'sample')}</div>
          <div class="sample-planet course-layer" data-course="preview" data-course-active>${planetVisual(planetFor(lead, lead.routes[0]), { size: 'card' })}</div>
        </div>
        <div><h2>先读一个精选案例</h2><p>${esc(lead.title)}</p><a class="back" href="${comparisonLink(lead)}">打开${count >= 3 ? count + '线' : '双线'}历程 →</a></div>
      </aside>
    </div>
  </div>`;
}

export function fillExample(form, index) {
  const field = form.elements.question;
  field.value = examples[index] ?? '';
  field.focus();
}
