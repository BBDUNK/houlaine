import { back, esc, kanshanImg } from './common.js';
import { questionLink } from '../router.js';

const EXAMPLES = [
  '比较在国内读研还是出国读研',
  '大厂拼搏和考公进体制怎么选？',
  '30岁了，要不要裸辞转行？'
];

export function customView(lead, { available, error, input, request, progressMessage, stepIndex }) {
  const running = Boolean(request);
  const statusText = running
    ? (progressMessage || '正在拆解你的选择…')
    : (error || (available === null ? '正在检测实时服务连接…' : available === false ? '当前预览未连接知乎实时接口，可先体验下方 8 组精选平行剧场。' : ''));

  return `<div class="focus-page">
    <div class="theater-crumb">${back}</div>
    <section class="composer-card">
      <div class="hero-top">
        <div class="kanshan-avatar">${kanshanImg(running ? 'laptop' : 'greet', '刘看山 AI 编织助手')}</div>
        <div class="hero-copy">
          <span class="pill-tag pill-tag--blue">知乎搜索 + 知乎直答实时编织</span>
          <h1>我的专属平行世界线</h1>
          <p class="hero-sub">支持自然语言提问（如「A 还是 B」「A 和 B 怎么选」「要不要做某事」）。系统并行检索知乎真实亲历并逐字核验原句，生成后直接进入平行时间轴对照剧场。</p>
        </div>
      </div>

      <form id="custom-form" class="custom-form">
        <label for="custom-question">写下你正在纠结的人生选择</label>
        <textarea id="custom-question" name="question" rows="3" maxlength="160" required ${running ? 'readonly' : ''} placeholder="例如：普通一本大三，在国内读研还是出国读研？">${esc(input)}</textarea>
        <p class="meta-text">问题仅用于知乎检索与直答提取，请省略真实姓名与联系方式。</p>
        <div class="hero-chips">
          ${EXAMPLES.map((ex, i) => `<button type="button" class="prompt-chip" data-example="${i}" ${running ? 'disabled' : ''}>${esc(ex)}</button>`).join('')}
        </div>
        <div class="form-actions">
          <button type="submit" class="primary" ${running || available !== true ? 'disabled' : ''}>${running ? '正在编织中…' : '开始实时编织'}</button>
          ${running ? '<button type="button" class="secondary" data-action="custom-cancel">取消生成</button>' : ''}
          ${!running && available === false ? '<button type="button" class="secondary" data-action="custom-recheck">重新检测连接</button>' : ''}
        </div>
      </form>

      ${statusText ? `<p id="generation-status" class="status-banner" role="status">${esc(statusText)}</p>` : '<p id="generation-status" class="status-banner" role="status" hidden></p>'}

      <div class="weaver-skeleton${running ? ' is-running' : ''}" id="weaver-steps" aria-label="实时编织步骤">
        ${[
          ['01 拆解', '识别两条平行选择'],
          ['02 检索', '并行搜索知乎亲历'],
          ['03 编织', '直答提炼时间节点'],
          ['04 核验', '逐字校验原句出处']
        ].map(([code, desc], i) => {
          const cls = running ? (i < stepIndex ? ' is-done' : i === stepIndex ? ' is-active' : '') : '';
          return `<div class="weaver-step${cls}"><strong>${code}</strong><span>${desc}</span></div>`;
        }).join('')}
      </div>

      ${lead ? `<p class="composer-foot"><a class="source-link" href="${questionLink(lead.id)}">先看精选主章「${esc(lead.title)}」→</a></p>` : ''}
    </section>
  </div>`;
}

export function fillExample(form, index) {
  const field = form.elements.question;
  field.value = EXAMPLES[index] ?? '';
  field.focus();
}
