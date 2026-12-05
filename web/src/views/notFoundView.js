import { back, kanshanAvatar } from './common.js';
export function notFoundView(kanshan) {
  return `<div class="focus-page"><section class="composer-card">
    <div class="hero-top">
      ${kanshanAvatar(kanshan, { size: 'md', animatedPose: 'idle', alt: '刘看山' })}
      <div class="hero-copy">
        <h1>未找到这条平行人生</h1>
        <p class="hero-sub">链接可能已失效或尚未收录。你可以回到「后来呢」平行广场浏览七大星区，或直接定制专属提问。</p>
      </div>
    </div>
    <p class="composer-foot">${back}</p>
  </section></div>`;
}
