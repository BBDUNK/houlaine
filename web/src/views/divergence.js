import { esc } from './common.js';

const PRESET_BASE = {
  'study-domestic-vs-abroad': [571024, 130205],
  'bigtech-vs-civil-service': [619042, 148596],
  'work-vs-postgrad-retry': [482190, 121704],
  'pivot-vs-stay-deep': [538411, 136902],
  'city-choice': [409420, 129848],
  'high-school-love': [334581, 106824],
  'college-major': [456903, 138412],
  'roommate-friends': [523299, 114930]
};

function hashSeed(input) {
  let h = 2166136261;
  for (const ch of String(input ?? 'worldline')) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function branchMeta(routeIndex) {
  if (routeIndex === 0) return { tone: 'alpha', symbol: '路线 A', prefix: '0' };
  if (routeIndex === 1) return { tone: 'beta', symbol: '路线 B', prefix: '1' };
  return { tone: 'alpha', symbol: `路线 ${routeIndex + 1}`, prefix: '2' };
}

export function divergenceNumber(question, routeIndex = null, narratorIndex = 0, sceneIndex = 0) {
  if (!question) return '1.048596';
  const id = question.id ?? question.title ?? 'custom';
  if (routeIndex === null || routeIndex < 0) {
    const preset = PRESET_BASE[id];
    const frac = preset ? preset[0] : (hashSeed(id) % 899999) + 100000;
    return `1.${String(frac).padStart(6, '0')}`;
  }
  const meta = branchMeta(routeIndex);
  const preset = PRESET_BASE[id];
  const base = preset?.[routeIndex] ?? ((hashSeed(`${id}:${routeIndex}`) % 880000) + 110000);
  const delta = narratorIndex * 1847 + sceneIndex * 419;
  const frac = (base + delta) % 1000000;
  return `${meta.prefix}.${String(frac).padStart(6, '0')}`;
}

export function heroAttractorSvg(lead) {
  const alpha = lead.routes[0];
  const beta = lead.routes[1];
  const stages = (alpha?.stageLabels ?? ['起点', '转折', '后来']).slice(0, 4);
  const stageXs = [164, 254, 344, 434];
  const alphaYs = [82, 62, 52, 46];
  const betaYs = [158, 178, 188, 194];

  const alphaNodes = stages.map((stage, i) => {
    const x = stageXs[i] ?? 434;
    const y = alphaYs[i] ?? 46;
    return `<g>
      <circle cx="${x}" cy="${y}" r="6.5" fill="#ebf3ff"/>
      <circle cx="${x}" cy="${y}" r="3.4" fill="#0066ff"/>
      <text x="${x}" y="${y - 13}" text-anchor="middle" class="svg-stage-label">${esc(stage)}</text>
    </g>`;
  }).join('');

  const betaNodes = stages.map((stage, i) => {
    const x = stageXs[i] ?? 434;
    const y = betaYs[i] ?? 194;
    return `<g>
      <circle cx="${x}" cy="${y}" r="6.5" fill="#ecfdf5"/>
      <circle cx="${x}" cy="${y}" r="3.4" fill="#0f766e"/>
      <text x="${x}" y="${y + 20}" text-anchor="middle" class="svg-stage-label">${esc(stage)}</text>
    </g>`;
  }).join('');

  return `<svg class="attractor-svg" viewBox="0 0 480 236" fill="none" role="img" aria-label="平行世界线分叉示意：${esc(alpha?.name ?? '路线 A')} 与 ${esc(beta?.name ?? '路线 B')}">
    <g stroke="#eceff4" stroke-width="1">
      <line x1="20" y1="120" x2="460" y2="120" stroke-dasharray="3 4"/>
      <line x1="164" y1="88" x2="164" y2="152" stroke-dasharray="2 3"/>
      <line x1="254" y1="68" x2="254" y2="172" stroke-dasharray="2 3"/>
      <line x1="344" y1="58" x2="344" y2="182" stroke-dasharray="2 3"/>
      <line x1="434" y1="52" x2="434" y2="188" stroke-dasharray="2 3"/>
    </g>

    <path d="M24 120 L84 120" stroke="#9aa5b8" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M84 120 C130 120, 162 66, 254 62 C322 58, 376 48, 456 46" stroke="#0066ff" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M84 120 C130 120, 162 174, 254 178 C322 182, 376 192, 456 194" stroke="#0f766e" stroke-width="2.4" stroke-linecap="round"/>

    <circle cx="84" cy="120" r="10" fill="#ebf3ff"/>
    <circle cx="84" cy="120" r="5" fill="#ffffff" stroke="#0066ff" stroke-width="2.2"/>
    <text x="84" y="146" text-anchor="middle" class="svg-origin-label">岔路口</text>

    ${alphaNodes}
    ${betaNodes}

    <text x="20" y="26" class="svg-field-tag svg-field-tag--alpha">路线 A · ${esc(alpha?.name ?? '选项 A')}</text>
    <text x="20" y="222" class="svg-field-tag svg-field-tag--beta">路线 B · ${esc(beta?.name ?? '选项 B')}</text>
  </svg>`;
}

export function choiceForkSvg(question) {
  const alpha = question.routes[0];
  const beta = question.routes[1];
  return `<svg class="fork-svg" viewBox="0 0 420 116" fill="none" role="img" aria-label="两条平行世界线分叉示意">
    <line x1="16" y1="58" x2="404" y2="58" stroke="#e5eaf2" stroke-dasharray="3 4"/>
    <path d="M20 58 L90 58" stroke="#9aa5b8" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M90 58 C148 58, 178 28, 254 28 L392 28" stroke="#0066ff" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M90 58 C148 58, 178 88, 254 88 L392 88" stroke="#0f766e" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="90" cy="58" r="9" fill="#ebf3ff"/>
    <circle cx="90" cy="58" r="4.8" fill="#ffffff" stroke="#0066ff" stroke-width="2.2"/>
    <circle cx="392" cy="28" r="4" fill="#0066ff"/>
    <circle cx="392" cy="88" r="4" fill="#0f766e"/>
    <text x="20" y="46" class="svg-origin-label">此刻</text>
    <text x="228" y="18" class="svg-field-tag svg-field-tag--alpha">路线 A · ${esc(alpha?.actionLabel ?? '选项 A')}</text>
    <text x="228" y="108" class="svg-field-tag svg-field-tag--beta">路线 B · ${esc(beta?.actionLabel ?? '选项 B')}</text>
  </svg>`;
}
