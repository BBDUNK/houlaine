import { back } from './common.js';
export function notFoundView() {
  return `<section class="empty"><h1>这道题还没收录</h1><p>可以回到广场，重新挑一个感兴趣的问题。</p>${back}</section>`;
}
