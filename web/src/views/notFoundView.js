import { back, kanshanImg } from './common.js';
export function notFoundView() {
  return `<div class="focus-wrap"><section class="empty">
    <aside class="kanshan-dock kanshan-dock--top">
      <div class="kanshan-avatar">${kanshanImg('idle', '刘看山')}</div>
      <div class="kanshan-body">
        <div class="kanshan-header"><span class="kanshan-name">刘看山</span><span class="kanshan-role">AI 选线助手</span></div>
        <p class="kanshan-reply">这道题还没收录进档案库。可以回到世界线广场挑一个感兴趣的人生岔路口，或直接输入你自己的困惑。</p>
      </div>
    </aside>
    <h1 class="page-title">未找到对应的世界线</h1>
    <p>你可以返回首页浏览全部 8 组精选平行世界线。</p>
    ${back}
  </section></div>`;
}
