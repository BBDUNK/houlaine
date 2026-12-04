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
  if (routeIndex === 0) return { tone: 'alpha', symbol: '路线 A', short: 'A', prefix: '0' };
  if (routeIndex === 1) return { tone: 'beta', symbol: '路线 B', short: 'B', prefix: '1' };
  return { tone: 'alpha', symbol: `路线 ${routeIndex + 1}`, short: String(routeIndex + 1), prefix: '2' };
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
  const alphaYs = [62, 46, 38, 34];
  const betaYs = [122, 138, 146, 150];

  const alphaNodes = stages.map((stage, i) => {
    const x = stageXs[i] ?? 434;
    const y = alphaYs[i] ?? 34;
    return `<g>
      <circle cx="${x}" cy="${y}" r="5.5" fill="#ebf3ff"/>
      <circle cx="${x}" cy="${y}" r="3" fill="#0066ff"/>
      <text x="${x}" y="${y - 11}" text-anchor="middle" class="svg-stage-label">${esc(stage)}</text>
    </g>`;
  }).join('');

  const betaNodes = stages.map((stage, i) => {
    const x = stageXs[i] ?? 434;
    const y = betaYs[i] ?? 150;
    return `<g>
      <circle cx="${x}" cy="${y}" r="5.5" fill="#e9f7f3"/>
      <circle cx="${x}" cy="${y}" r="3" fill="#0e7c66"/>
      <text x="${x}" y="${y + 18}" text-anchor="middle" class="svg-stage-label">${esc(stage)}</text>
    </g>`;
  }).join('');

  return `<svg class="attractor-svg" viewBox="0 0 480 184" fill="none" role="img" aria-label="平行世界线分叉示意：${esc(alpha?.name ?? '路线 A')} 与 ${esc(beta?.name ?? '路线 B')}">
    <g stroke="#eceff4" stroke-width="1">
      <line x1="20" y1="92" x2="460" y2="92" stroke-dasharray="3 4"/>
      <line x1="164" y1="68" x2="164" y2="116" stroke-dasharray="2 3"/>
      <line x1="254" y1="52" x2="254" y2="132" stroke-dasharray="2 3"/>
      <line x1="344" y1="44" x2="344" y2="140" stroke-dasharray="2 3"/>
      <line x1="434" y1="40" x2="434" y2="144" stroke-dasharray="2 3"/>
    </g>

    <path d="M24 92 L82 92" stroke="#9aa5b8" stroke-width="2" stroke-linecap="round"/>
    <path d="M82 92 C126 92, 160 50, 254 46 C322 42, 376 36, 456 34" stroke="#0066ff" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M82 92 C126 92, 160 134, 254 138 C322 142, 376 148, 456 150" stroke="#0e7c66" stroke-width="2.2" stroke-linecap="round"/>

    <circle cx="82" cy="92" r="8.5" fill="#ebf3ff"/>
    <circle cx="82" cy="92" r="4.5" fill="#ffffff" stroke="#0066ff" stroke-width="2"/>
    <text x="82" y="114" text-anchor="middle" class="svg-origin-label">岔路口</text>

    ${alphaNodes}
    ${betaNodes}

    <text x="20" y="22" class="svg-field-tag svg-field-tag--alpha">路线 A · ${esc(alpha?.name ?? '选项 A')}</text>
    <text x="20" y="174" class="svg-field-tag svg-field-tag--beta">路线 B · ${esc(beta?.name ?? '选项 B')}</text>
  </svg>`;
}
