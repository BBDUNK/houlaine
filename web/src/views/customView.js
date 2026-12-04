import { back, esc, kanshanImg } from './common.js';
import { questionLink } from '../router.js';
import { planetFor, planetVisual } from '../planets.js';

const examples = [
  '比较在国内读研还是出国读研',
  '去互联网大厂拼搏还是考公进体制',
  '30岁裸辞转行重启还是留在原行业深耕'
];

export function customView(lead, { available, error, input }) {
  return `<div class="focus-wrap">
    <div class="crumb">${back}</div>
    <section class="custom-panel">
      <span class="feed-kicker">实时知乎检索 + 知乎直答编织</span>
      <h1 class="page-title planet-choice-label">${planetVisual(planetFor(lead, lead.routes[0]), { size: 'card' })}我的专属世界线</h1>
      <p class="premise">输入你正在犹豫的一个两难选择，刘看山会帮你实时检索知乎过来人的中文回答，并用知乎直答编织两条可对照的平行世界线。</p>

      <aside class="kanshan-dock" aria-label="刘看山实时编织助手">
        <div class="kanshan-avatar">${kanshanImg('laptop', '刘看山正在查阅知乎')}</div>
        <div class="kanshan-body">
          <div class="kanshan-header">
            <span class="kanshan-name">刘看山</span>
            <span class="kanshan-role">AI 编织助手</span>
          </div>
          <p class="kanshan-reply">用「A 还是 B」写下你的两难问题，我会并行检索两条路线的真实知乎中文回答，并逐字核验原句出处，绝不替你瞎编结局。</p>
        </div>
      </aside>

      <div class="weaver-steps" id="weaver-steps" aria-label="生成流程">
        <div class="weaver-step"><b>01 拆解</b>识别两条选择</div>
        <div class="weaver-step"><b>02 检索</b>并行搜索知乎</div>
        <div class="weaver-step"><b>03 编织</b>知乎直答提炼</div>
        <div class="weaver-step"><b>04 核验</b>逐字对齐原句</div>
      </div>

      <form id="custom-form">
        <label for="question">写下你的两难选择</label>
        <textarea name="question" id="question" maxlength="160" required rows="3" placeholder="比如：本科毕业后，去大厂拼搏还是考公进体制？">${esc(input)}</textarea>
        <p class="rail-note" id="search-privacy">问题仅用于知乎检索和直答，请省略姓名、联系方式和具体住址。</p>
        <div class="example-pills" aria-label="一键填入示范问题">${examples.map((example, i) => `<button class="secondary" data-example="${i}" type="button">${esc(example)}</button>`).join('')}</div>
        <button class="primary" type="submit" ${available === false ? 'disabled' : ''}>生成我的世界线</button>
      </form>

      <p class="status-console" id="generation-status" role="status">${esc(error || (available === false ? '当前预览未连接实时服务，可以先阅读精选世界线。' : ''))}</p>
      <p><a class="rail-link" href="${questionLink(lead.id)}">先看精选「国内 vs 出国读研」双世界线 →</a></p>
    </section>
  </div>`;
}

export function fillExample(form, index) {
  const field = form.elements.question;
  field.value = examples[index] ?? '';
  field.focus();
}
