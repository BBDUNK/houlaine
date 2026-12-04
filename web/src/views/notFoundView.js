import { back, kanshanImg } from './common.js';
export function notFoundView() {
  return `<div class="focus-page"><section class="composer-card">
    <div class="hero-top">
      <div class="kanshan-avatar">${kanshanImg('idle', '刘看山')}</div>
      <div class="hero-copy">
        <h1>未找到这条平行世界线</h1>
        <p class="hero-sub">链接可能已失效或尚未收录。你可以回到广场浏览精选对照，或直接输入你的问题实时生成。</p>
      </div>
    </div>
    <p class="composer-foot">${back}</p>
  </section></div>`;
}
