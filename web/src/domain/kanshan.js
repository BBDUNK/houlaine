// 5-Slot Liu Kanshan Customization Domain & Layered Avatar Renderer
// Uses official transparent portrait.webp as base (competition showcase only).

const STORAGE_KEY = 'houlaine_kanshan_v1';

export const KANSHAN_ZONES = [
  { id: 'all', label: '自由探索者', desc: '全七大星区自由漫游' },
  { id: 'childhood', label: '回望童年', desc: '童年与成长星区' },
  { id: 'school', label: '中学冲刺', desc: '中学与升学星区' },
  { id: 'university', label: '大学与深造', desc: '毕业四岔口、考研留学' },
  { id: 'career', label: '职场进阶', desc: '大厂、体制、外企与转行' },
  { id: 'city', label: '城市落脚', desc: '一线、新一线与返乡县城' },
  { id: 'relationships', label: '情感与家', desc: '婚恋节奏、独身与丁克' },
  { id: 'later', label: '中年与远方', desc: '35岁转型与提前 FIRE' }
];

export const KANSHAN_HATS = [
  { id: 'none', label: '原生空装', tag: '清爽无帽' },
  { id: 'grad', label: '学士帽', tag: '深造升学' },
  { id: 'bucket', label: '知乎蓝渔夫帽', tag: '城市漫游' },
  { id: 'beanie', label: '暖橙针织帽', tag: '冬日陪伴' },
  { id: 'helmet', label: '宇航探索盔', tag: '星区远航' },
  { id: 'headset', label: '降噪大耳机', tag: '专注沉浸' },
  { id: 'beret', label: '深青贝雷帽', tag: '文艺思辨' }
];

export const KANSHAN_ACCESSORIES = [
  { id: 'none', label: '无配饰', tag: '自然本色' },
  { id: 'glasses', label: '黑框圆眼镜', tag: '理性书卷' },
  { id: 'shades', label: '酷黑墨镜', tag: '冷静旁观' },
  { id: 'scarf', label: '暖红围巾', tag: '温柔护航' },
  { id: 'tie', label: '知乎蓝领带', tag: '职场实干' },
  { id: 'bowtie', label: '深青领结', tag: '正式答辩' },
  { id: 'compass', label: '岔口指南针', tag: '探索方向' }
];

export const KANSHAN_GEARS = [
  { id: 'none', label: '轻装上阵', tag: '无随身物' },
  { id: 'laptop', label: '笔记本电脑', tag: '极客 / 职场' },
  { id: 'coffee', label: '热拿铁咖啡', tag: '清醒续命' },
  { id: 'books', label: '备考资料书', tag: '考研 / 考公' },
  { id: 'suitcase', label: '远行行李箱', tag: '迁徙 / 留学' },
  { id: 'camera', label: '复古胶片机', tag: '记录后来' },
  { id: 'briefcase', label: '深色公文包', tag: '体制 / 商务' }
];

export const KANSHAN_PERSONAS = [
  {
    id: 'sharp',
    label: '犀利拆解派',
    desc: '直指每条路的隐性代价与盲区',
    bg: '#eef5ff',
    border: '#bfd9ff',
    ring: '#0066ff',
    sample: '别只看别人上岸那天的高光，翻到第 2 幕看看他们最想放弃的瞬间。'
  },
  {
    id: 'gentle',
    label: '温柔共情派',
    desc: '陪你慢慢对照，不催促你做决定',
    bg: '#ebf7f4',
    border: '#b3dfd4',
    ring: '#0e7c66',
    sample: '每个岔路口都会让人发慌，先借过来人的故事喘口气，你的节奏同样算数。'
  },
  {
    id: 'data',
    label: '冷静账本派',
    desc: '按时间、成本与可逆性做结构化对照',
    bg: '#f3f0ff',
    border: '#d3c7ff',
    ring: '#6d4aff',
    sample: '把薪资、房租、时间沉没成本和退路并排摆开，情绪就会让位给清晰判断。'
  },
  {
    id: 'witty',
    label: '轻松吐槽派',
    desc: '用一点人间清醒消解内卷焦虑',
    bg: '#fff6e8',
    border: '#f3d39e',
    ring: '#c26d00',
    sample: '没有哪条路是纯爽文——大厂有大厂的秃，县城有县城的卷，选你能忍的那个就行。'
  }
];

export const DEFAULT_KANSHAN = {
  zone: 'all',
  hat: 'none',
  accessory: 'none',
  gear: 'none',
  persona: 'sharp',
  customized: false
};

function validIn(list, value, fallback) {
  return list.some(item => item.id === value) ? value : fallback;
}

export function normalizeKanshan(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_KANSHAN };
  const profile = {
    zone: validIn(KANSHAN_ZONES, raw.zone, DEFAULT_KANSHAN.zone),
    hat: validIn(KANSHAN_HATS, raw.hat, DEFAULT_KANSHAN.hat),
    accessory: validIn(KANSHAN_ACCESSORIES, raw.accessory, DEFAULT_KANSHAN.accessory),
    gear: validIn(KANSHAN_GEARS, raw.gear, DEFAULT_KANSHAN.gear),
    persona: validIn(KANSHAN_PERSONAS, raw.persona, DEFAULT_KANSHAN.persona),
    customized: Boolean(raw.customized)
  };
  return profile;
}

export function loadKanshan() {
  try {
    const text = globalThis.localStorage?.getItem(STORAGE_KEY);
    return text ? normalizeKanshan(JSON.parse(text)) : { ...DEFAULT_KANSHAN };
  } catch {
    return { ...DEFAULT_KANSHAN };
  }
}

export function saveKanshan(profile) {
  const clean = normalizeKanshan(profile);
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch { /* Private browsing fallback. */ }
  return clean;
}

export function randomKanshan() {
  const pickOne = list => list[Math.floor(Math.random() * list.length)].id;
  const nonEmpty = list => list.slice(1)[Math.floor(Math.random() * (list.length - 1))].id;
  return {
    zone: pickOne(KANSHAN_ZONES),
    hat: nonEmpty(KANSHAN_HATS),
    accessory: nonEmpty(KANSHAN_ACCESSORIES),
    gear: nonEmpty(KANSHAN_GEARS),
    persona: pickOne(KANSHAN_PERSONAS),
    customized: true
  };
}

export function personaInfo(profile) {
  return KANSHAN_PERSONAS.find(p => p.id === profile?.persona) ?? KANSHAN_PERSONAS[0];
}

export function zoneInfo(profile) {
  return KANSHAN_ZONES.find(z => z.id === profile?.zone) ?? KANSHAN_ZONES[0];
}

export function describeKanshan(profile) {
  const parts = [];
  const hat = KANSHAN_HATS.find(x => x.id === profile.hat);
  const acc = KANSHAN_ACCESSORIES.find(x => x.id === profile.accessory);
  const gear = KANSHAN_GEARS.find(x => x.id === profile.gear);
  if (hat && hat.id !== 'none') parts.push(hat.label);
  if (acc && acc.id !== 'none') parts.push(acc.label);
  if (gear && gear.id !== 'none') parts.push(gear.label);
  return parts.length ? parts.join(' · ') : '原生空装';
}

function hatSvg(id) {
  switch (id) {
    case 'grad':
      return `<g class="ks-layer ks-hat">
        <polygon points="60,12 102,26 60,39 18,26" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
        <rect x="40" y="31" width="40" height="10" rx="3" fill="#334155"/>
        <line x1="94" y1="28" x2="98" y2="47" stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="98" cy="49" r="3.2" fill="#f59e0b"/>
      </g>`;
    case 'bucket':
      return `<g class="ks-layer ks-hat">
        <path d="M24,38 Q60,26 96,38 Q86,44 60,44 Q34,44 24,38 Z" fill="#0052cc"/>
        <path d="M35,36 L40,18 Q60,13 80,18 L85,36 Z" fill="#0066ff" stroke="#0047b3" stroke-width="1.8"/>
        <path d="M37,31 Q60,35 83,31" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0.85"/>
      </g>`;
    case 'beanie':
      return `<g class="ks-layer ks-hat">
        <circle cx="60" cy="12" r="6" fill="#fb923c"/>
        <path d="M32,37 C32,16 88,16 88,37 Z" fill="#ea580c" stroke="#c2410c" stroke-width="1.8"/>
        <rect x="29" y="32" width="62" height="10" rx="5" fill="#f97316" stroke="#c2410c" stroke-width="1.5"/>
      </g>`;
    case 'helmet':
      return `<g class="ks-layer ks-hat">
        <circle cx="60" cy="54" r="40" fill="rgba(191,219,254,0.22)" stroke="#60a5fa" stroke-width="3"/>
        <path d="M34,36 A30,30 0 0 1 68,24" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" opacity="0.8"/>
        <circle cx="96" cy="46" r="4" fill="#0066ff"/>
      </g>`;
    case 'headset':
      return `<g class="ks-layer ks-hat">
        <path d="M26,56 C26,18 94,18 94,56" fill="none" stroke="#334155" stroke-width="5.5" stroke-linecap="round"/>
        <rect x="19" y="48" width="11" height="22" rx="5" fill="#1e293b" stroke="#0066ff" stroke-width="2"/>
        <rect x="90" y="48" width="11" height="22" rx="5" fill="#1e293b" stroke="#0066ff" stroke-width="2"/>
      </g>`;
    case 'beret':
      return `<g class="ks-layer ks-hat">
        <path d="M27,36 C25,18 75,12 94,28 C96,35 84,41 60,40 C38,40 28,39 27,36 Z" fill="#0e7c66" stroke="#095949" stroke-width="1.8"/>
        <line x1="60" y1="16" x2="63" y2="10" stroke="#095949" stroke-width="2.5" stroke-linecap="round"/>
      </g>`;
    default:
      return '';
  }
}

function accessorySvg(id) {
  switch (id) {
    case 'glasses':
      return `<g class="ks-layer ks-acc">
        <circle cx="47" cy="57" r="9.5" fill="rgba(255,255,255,0.28)" stroke="#1e293b" stroke-width="2.6"/>
        <circle cx="73" cy="57" r="9.5" fill="rgba(255,255,255,0.28)" stroke="#1e293b" stroke-width="2.6"/>
        <line x1="56.5" y1="57" x2="63.5" y2="57" stroke="#1e293b" stroke-width="2.6"/>
      </g>`;
    case 'shades':
      return `<g class="ks-layer ks-acc">
        <rect x="35" y="50" width="22" height="14" rx="5" fill="#0f172a"/>
        <rect x="63" y="50" width="22" height="14" rx="5" fill="#0f172a"/>
        <line x1="57" y1="55" x2="63" y2="55" stroke="#0f172a" stroke-width="3"/>
        <line x1="39" y1="54" x2="46" y2="54" stroke="#60a5fa" stroke-width="1.8" stroke-linecap="round"/>
        <line x1="67" y1="54" x2="74" y2="54" stroke="#60a5fa" stroke-width="1.8" stroke-linecap="round"/>
      </g>`;
    case 'scarf':
      return `<g class="ks-layer ks-acc">
        <path d="M35,81 Q60,91 85,81 L83,92 Q60,101 37,92 Z" fill="#dc2626"/>
        <path d="M68,87 L79,87 L83,108 L71,106 Z" fill="#b91c1c"/>
        <line x1="44" y1="86" x2="76" y2="86" stroke="#fca5a5" stroke-width="1.8" stroke-dasharray="4 3"/>
      </g>`;
    case 'tie':
      return `<g class="ks-layer ks-acc">
        <polygon points="55,83 65,83 63,91 57,91" fill="#0047b3"/>
        <polygon points="57,91 63,91 66,112 60,117 54,112" fill="#0066ff"/>
      </g>`;
    case 'bowtie':
      return `<g class="ks-layer ks-acc">
        <polygon points="44,81 58,88 44,95" fill="#0e7c66"/>
        <polygon points="76,81 62,88 76,95" fill="#0e7c66"/>
        <circle cx="60" cy="88" r="3.6" fill="#095949"/>
      </g>`;
    case 'compass':
      return `<g class="ks-layer ks-acc">
        <path d="M44,82 Q60,95 76,82" fill="none" stroke="#b45309" stroke-width="2"/>
        <circle cx="60" cy="95" r="8.5" fill="#fffbeb" stroke="#d97706" stroke-width="2.2"/>
        <polygon points="60,89 63,95 60,101 57,95" fill="#dc2626"/>
      </g>`;
    default:
      return '';
  }
}

function gearSvg(id) {
  switch (id) {
    case 'laptop':
      return `<g class="ks-layer ks-gear" transform="translate(82,78)">
        <rect x="2" y="2" width="28" height="19" rx="3" fill="#1e293b" stroke="#0066ff" stroke-width="1.8"/>
        <rect x="6" y="6" width="20" height="11" rx="1" fill="#dbeafe"/>
        <rect x="-1" y="22" width="34" height="4" rx="2" fill="#64748b"/>
      </g>`;
    case 'coffee':
      return `<g class="ks-layer ks-gear" transform="translate(86,76)">
        <rect x="4" y="8" width="18" height="22" rx="3" fill="#ffffff" stroke="#92400e" stroke-width="2"/>
        <rect x="4" y="14" width="18" height="8" fill="#d97706"/>
        <rect x="2" y="4" width="22" height="5" rx="2" fill="#78350f"/>
      </g>`;
    case 'books':
      return `<g class="ks-layer ks-gear" transform="translate(82,78)">
        <rect x="2" y="14" width="28" height="8" rx="2" fill="#0066ff"/>
        <rect x="5" y="6" width="25" height="8" rx="2" fill="#0e7c66"/>
        <rect x="8" y="-1" width="22" height="7" rx="2" fill="#f59e0b"/>
      </g>`;
    case 'suitcase':
      return `<g class="ks-layer ks-gear" transform="translate(84,74)">
        <path d="M9,6 L9,2 L19,2 L19,6" fill="none" stroke="#475569" stroke-width="2.2"/>
        <rect x="3" y="6" width="22" height="26" rx="4" fill="#0284c7" stroke="#0369a1" stroke-width="2"/>
        <line x1="9" y1="10" x2="9" y2="28" stroke="#bae6fd" stroke-width="1.8"/>
        <line x1="19" y1="10" x2="19" y2="28" stroke="#bae6fd" stroke-width="1.8"/>
      </g>`;
    case 'camera':
      return `<g class="ks-layer ks-gear" transform="translate(82,80)">
        <rect x="2" y="5" width="28" height="19" rx="4" fill="#334155"/>
        <rect x="8" y="1" width="9" height="5" rx="1.5" fill="#475569"/>
        <circle cx="16" cy="14.5" r="6" fill="#0f172a" stroke="#e2e8f0" stroke-width="2"/>
        <circle cx="25" cy="9" r="2" fill="#f59e0b"/>
      </g>`;
    case 'briefcase':
      return `<g class="ks-layer ks-gear" transform="translate(82,79)">
        <path d="M10,6 L10,2 L22,2 L22,6" fill="none" stroke="#78350f" stroke-width="2.2"/>
        <rect x="2" y="6" width="28" height="20" rx="3" fill="#92400e" stroke="#78350f" stroke-width="2"/>
        <rect x="13" y="13" width="6" height="4" rx="1" fill="#fbbf24"/>
      </g>`;
    default:
      return '';
  }
}

export function kanshanAvatarHtml(profile, { size = 'md', animatedPose = null, alt = '刘看山' } = {}) {
  const p = normalizeKanshan(profile);
  const persona = personaInfo(p);
  const hasLayers = p.hat !== 'none' || p.accessory !== 'none' || p.gear !== 'none';
  const baseUrl = import.meta.env.BASE_URL + 'kanshan/';

  // Use lightweight animated WebP when uncustomized and an animated pose is requested;
  // whenever user customized gear/hat/accessory (or in studio), render the crisp layered portrait!
  if (!hasLayers && animatedPose && size !== 'lg') {
    const safe = ['greet', 'idle', 'laptop', 'sway'].includes(animatedPose) ? animatedPose : 'idle';
    return `<div class="kanshan-avatar kanshan-avatar--${size}" style="--ks-bg:${persona.bg};--ks-border:${persona.border};--ks-ring:${persona.ring}">
      <img src="${baseUrl}${safe}.webp" alt="${alt}" loading="lazy">
    </div>`;
  }

  return `<div class="kanshan-avatar kanshan-avatar--${size} kanshan-avatar--layered" style="--ks-bg:${persona.bg};--ks-border:${persona.border};--ks-ring:${persona.ring}">
    <img class="ks-base" src="${baseUrl}portrait.webp" alt="${alt}">
    <svg class="ks-overlay" viewBox="0 0 120 120" aria-hidden="true">
      ${hatSvg(p.hat)}
      ${accessorySvg(p.accessory)}
      ${gearSvg(p.gear)}
    </svg>
  </div>`;
}

export function theaterCompanionNote(profile, question, pickedRouteObj, canSwapPair) {
  const persona = personaInfo(profile);
  if (pickedRouteObj) {
    const other = question.routes.find(r => r.id !== pickedRouteObj.id);
    const otherName = other ? `「${other.name}」` : '另一条世界线';
    if (persona.id === 'sharp') {
      return `你倾向了「${pickedRouteObj.name}」。建议重点反看${otherName}的中间磨合与结局——真正影响选择的，往往是你还没经历过的隐性代价。`;
    }
    if (persona.id === 'gentle') {
      return `你对「${pickedRouteObj.name}」更有共鸣，这很正常。不妨也听听${otherName}过来人的故事，确认自己喜欢的是这条路的全部，而不只是开头的滤镜。`;
    }
    if (persona.id === 'data') {
      return `已标记你倾向「${pickedRouteObj.name}」。建议把${otherName}的时间跨度、现金流与可逆性并排对照，看看哪一边的最坏情况你更能兜底。`;
    }
    return `先站队「${pickedRouteObj.name}」没毛病！不过记得顺手扫一眼${otherName}——毕竟哪条路都不是纯爽文，挑个你最受得了的日常就行。`;
  }
  if (canSwapPair) {
    if (persona.id === 'sharp') return `同一条路上，不同人的际遇可能完全相反。点下方按钮换一对知乎亲历者，避开单一幸存者偏差。`;
    if (persona.id === 'gentle') return `每段经历都只代表一种可能。如果还想多听几种声音，点下方可以换另一组过来人继续陪你对照。`;
    if (persona.id === 'data') return `当前展示的只是单组样本。点击下方切换同路线其他亲历者，扩大样本视角后再看「后来怎样」。`;
    return `看完这组别急着下结论——同一条路有人真香有人劝退，点下方换一批过来人接着吃瓜对照！`;
  }
  return persona.sample;
}
