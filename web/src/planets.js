const atlas = new URL(import.meta.env.BASE_URL + 'flight/planetoids.webp', document.baseURI).href;

const landscapes = [
  '山野村舍', '灯火小镇', '湖畔书院', '山顶观测站', '夜读小屋',
  '潮汐海湾', '出发站台', '晨光城镇', '云间月台',
];

const routeStyles = {
  'study-domestic': ['indigo', 2, 3, 4, 7],
  'study-abroad': ['teal', 6, 5, 8, 7],
  'join-bigtech': ['indigo', 6, 7, 3, 8],
  'enter-civil-service': ['amber', 1, 2, 6, 7],
  'direct-work': ['teal', 6, 7, 3, 8],
  'postgrad-retry': ['indigo', 1, 4, 2, 8],
  'quit-and-pivot': ['violet', 7, 6, 3, 5],
  'stay-and-deepen': ['teal', 4, 3, 7, 8],
  'back-home': ['amber', 6, 0, 1],
  'stay-shenzhen': ['indigo', 6, 5, 7],
  'own-interest': ['teal', 2, 3, 8],
  'family-suggestion': ['violet', 1, 2, 4],
  'date-in-school': ['teal', 2, 1, 8],
  'wait-until-graduation': ['violet', 4, 6, 7],
  'live-with-friends': ['amber', 1, 7, 4],
  'find-a-room': ['indigo', 6, 5, 8],
  // ENG-06 Multi-thread routes (3-thread & 4-thread galaxies)
  'direct-tech': ['indigo', 6, 7, 3],
  'domestic-grad': ['teal', 2, 4, 3],
  'abroad-study': ['amber', 8, 5, 6],
  'civil-entry': ['violet', 1, 7, 2],
  'stay-tier1': ['indigo', 7, 5, 8],
  'move-newtier1': ['teal', 5, 7, 2],
  'return-county': ['amber', 0, 1, 7],
  'early-marry': ['indigo', 1, 7, 8],
  'late-marry': ['teal', 5, 2, 7],
  'stay-single': ['amber', 3, 4, 8],
  'foreign-corp': ['indigo', 5, 7, 8],
  'freelance-path': ['teal', 6, 3, 1],
  'fire-path': ['amber', 0, 5, 8],
  'rural-roots': ['indigo', 0, 6, 1],
  'multi-sibling': ['teal', 1, 7, 2],
  'only-child': ['amber', 4, 5, 8],
};

const categoryStyles = {
  childhood: ['teal', 0, 1, 2, 6],
  school: ['indigo', 2, 4, 6, 3],
  university: ['indigo', 2, 3, 4, 6],
  career: ['violet', 6, 7, 3, 8],
  city: ['teal', 5, 1, 6, 7],
  relationships: ['violet', 1, 5, 8, 7],
  later: ['amber', 7, 0, 2, 8],
};

export function planetFor(item, route, scene, memberIndex = 0) {
  const siblings = item.branches ?? item.routes ?? [];
  const index = Math.max(0, siblings.findIndex(branch => branch.id === route?.id));
  const [baseTone, ...baseTiles] = categoryStyles[item.category] ?? categoryStyles.university;
  const otherTone = ['teal', 'amber', 'violet', 'indigo'].filter(tone => tone !== baseTone);
  const categoryTiles = [...baseTiles.slice(index % baseTiles.length), ...baseTiles.slice(0, index % baseTiles.length)];
  const [tone, ...routeTiles] = routeStyles[route?.id] ?? [index ? otherTone[(index - 1) % otherTone.length] : baseTone, ...categoryTiles];
  const shift = memberIndex % routeTiles.length;
  const tiles = [...routeTiles.slice(shift), ...routeTiles.slice(0, shift)];
  const phase = Math.max(0, route?.stageLabels?.indexOf(scene?.stage) ?? 0);
  const scale = [1, .69, .86, .61, .78, .92][memberIndex % 6];
  const silhouette = ['round', 'ring', 'moon', 'oval', 'double', 'tilted'][memberIndex % 6];
  return { tone, tiles, phase, scale, silhouette, landscape: landscapes[tiles[phase % tiles.length]] };
}

function surfaceStyle(tile) {
  return `--planet-sheet:url('${atlas}');--planet-x:${tile % 3 * 50}%;--planet-y:${Math.floor(tile / 3) * 50}%`;
}

export function planetVisual(planet, { size = 'map', previous } = {}) {
  const tile = planet.tiles[planet.phase % planet.tiles.length];
  const previousTile = previous?.tiles[previous.phase % previous.tiles.length];
  const turning = previousTile !== undefined && previousTile !== tile;
  const direction = turning && previous.phase > planet.phase ? 'reverse' : 'forward';
  return `<span class="planet-globe planet-globe--${size} planet-tone--${planet.tone}" aria-hidden="true"
    data-form="${planet.silhouette ?? 'round'}" style="--planet-scale:${planet.scale ?? 1}"
    data-planet-tile="${tile}" data-turn="${turning ? direction : ''}">
    ${turning ? `<span class="planet-art planet-art--previous" style="${surfaceStyle(previousTile)}"></span>` : ''}
    <span class="planet-art planet-art--current" style="${surfaceStyle(tile)}"></span></span>`;
}
