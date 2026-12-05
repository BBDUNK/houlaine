const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const frameDuration = 720;
let maps = [];

function center(node, bounds) {
  const rect = node.getBoundingClientRect();
  return { x: rect.left + rect.width / 2 - bounds.left, y: rect.top + rect.height / 2 - bounds.top,
    gap: node.hasAttribute('data-course-gap') };
}

function curve(from, to, axis) {
  if (axis === 'radial') {
    // Sweeping gravitational arc from galactic core outward to planet
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const perpX = -dy * 0.22;
    const perpY = dx * 0.22;
    const cx = (from.x + to.x) / 2 + perpX;
    const cy = (from.y + to.y) / 2 + perpY;
    return Array.from({ length: 29 }, (_, index) => {
      const t = index / 28;
      const s = 1 - t;
      return {
        x: s * s * from.x + 2 * s * t * cx + t * t * to.x,
        y: s * s * from.y + 2 * s * t * cy + t * t * to.y,
      };
    });
  }
  const horizontal = axis !== 'vertical' && Math.abs(to.x - from.x) >= Math.abs(to.y - from.y);
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2;
  const a = horizontal ? { x: midX, y: from.y } : { x: from.x, y: midY };
  const b = horizontal ? { x: midX, y: to.y } : { x: to.x, y: midY };
  return Array.from({ length: 25 }, (_, index) => {
    const t = index / 24;
    const s = 1 - t;
    const sample = key => s ** 3 * from[key] + 3 * s ** 2 * t * a[key] + 3 * s * t ** 2 * b[key] + t ** 3 * to[key];
    return { x: sample('x'), y: sample('y') };
  });
}

function stroke(ctx, points, progress, tint, width, opacity, dashed) {
  const distance = progress * (points.length - 1);
  const count = Math.floor(distance);
  const last = points[count];
  const next = points[count + 1] ?? last;
  const fraction = distance - count;
  const tip = { x: last.x + (next.x - last.x) * fraction, y: last.y + (next.y - last.y) * fraction };
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let step = 1; step <= count; step++) ctx.lineTo(points[step].x, points[step].y);
  ctx.lineTo(tip.x, tip.y);
  ctx.strokeStyle = tint;
  ctx.globalAlpha = opacity;
  ctx.lineWidth = width;
  ctx.setLineDash(dashed ? [5, 5] : []);
  ctx.stroke();
  return tip;
}

function makeStars(seed, count) {
  // Deterministic lightweight starfield speckles (no Math.random flicker on resize)
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const next = () => { h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  return Array.from({ length: count }, () => ({
    x: next(),
    y: next(),
    r: 0.55 + next() * 1.35,
    alpha: 0.22 + next() * 0.58,
    phase: next() * Math.PI * 2,
  }));
}

function mountMap(host, previous) {
  const canvas = host.querySelector('canvas[data-course-lines]');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return null;
  const origin = host.querySelector('[data-course-origin]');
  const groups = new Map();
  for (const node of host.querySelectorAll('[data-course]')) {
    const key = node.dataset.course;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(node);
  }
  const selections = new Map();
  const dark = Boolean(host.closest('.star-field'));
  const isGalaxy = host.classList.contains('galaxy-cosmos');
  const stars = dark ? makeStars(host.dataset.flightMap || 'star', isGalaxy ? 64 : 26) : [];
  let frame = 0;
  let started;
  let geometry;
  let width, height;

  function measure() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineCap = 'round';
    const axis = getComputedStyle(host).getPropertyValue('--course-axis').trim();
    geometry = [...groups].map(([key, nodes]) => {
      const offset = origin ? 1 : 0;
      const index = nodes.findIndex(node => node.hasAttribute('data-course-active'));
      const end = index < 0 ? -1 : index + offset;
      const points = nodes.map(node => center(node, bounds));
      if (origin) points.unshift(center(origin, bounds));
      const from = Math.min(previous?.get(key) ?? 0, points.length - 1);
      selections.set(key, Math.max(0, end));
      const tint = getComputedStyle(nodes[0]).getPropertyValue('--course-color').trim() || '#77a8ff';
      return { from, end, tint, segments: points.slice(1).map((to, i) => ({
        points: curve(points[i], to, axis), gap: points[i].gap || to.gap,
      })) };
    });
  }

  function paint(now) {
    started ??= now;
    const progress = reduceMotion.matches ? 1 : Math.min(1, (now - started) / frameDuration);
    const ease = 1 - (1 - progress) ** 2;
    ctx.clearRect(0, 0, width, height);

    if (stars.length) {
      ctx.setLineDash([]);
      for (const star of stars) {
        ctx.globalAlpha = star.alpha;
        ctx.fillStyle = star.r > 1.5 ? '#dbeafe' : '#b8d4ff';
        ctx.beginPath();
        ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const { from, end, segments, tint } of geometry) {
      const head = end < 0 ? -1 : from + (end - from) * ease;
      segments.forEach(({ points, gap }, index) => {
        stroke(ctx, points, 1, tint, dark ? (isGalaxy ? 1.35 : 1.7) : 1.25, dark ? (isGalaxy ? .35 : .6) : .4, isGalaxy ? true : gap);
        const portion = Math.min(1, head - index);
        if (portion <= 0) return;
        const tip = stroke(ctx, points, portion, tint, isGalaxy ? 2.6 : 2.5, .97, gap);
        if (progress < 1 && !gap && portion < 1) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = dark ? '#ffffff' : tint;
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, 3.4, 0, 2 * Math.PI);
          ctx.fill();
        }
      });
    }
    ctx.globalAlpha = 1;
    if (progress < 1) frame = requestAnimationFrame(paint);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    measure();
    paint(performance.now());
  }
  const observer = new ResizeObserver(refresh);
  observer.observe(host);
  refresh();
  return {
    key: host.dataset.flightMap,
    selections,
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}

export function renderFlightMaps(root) {
  const previous = new Map(maps.map(map => [map.key, map.selections]));
  for (const map of maps) map.dispose();
  maps = Array.from(root.querySelectorAll('[data-flight-map]'), host => mountMap(host, previous.get(host.dataset.flightMap))).filter(Boolean);
}
