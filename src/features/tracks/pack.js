/*
 * Circle packing for the company cloud: big companies get big circles, and every circle sits
 * tangent to its neighbours, like a field of dots. Deterministic, so the layout never jumps.
 *
 * Greedy front placement: circles go in largest first; each next one tries every position that
 * touches two already-placed circles (or one, at a few angles) and takes the free spot closest
 * to the centre. Distance is weighted so the cloud spreads wide rather than tall.
 */

const GAP = 6;

function fits(c, placed, width) {
  if (c.x - c.r < 0 || c.x + c.r > width) return false;
  for (const p of placed) {
    const dx = c.x - p.x;
    const dy = c.y - p.y;
    const min = c.r + p.r + GAP - 0.01;
    if (dx * dx + dy * dy < min * min) return false;
  }
  return true;
}

/** Positions that touch both a and b (circle–circle tangency). */
function tangentTo(a, b, r) {
  const ra = a.r + r + GAP;
  const rb = b.r + r + GAP;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  if (d > ra + rb || d < Math.abs(ra - rb) || d === 0) return [];
  const l = (ra * ra - rb * rb + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, ra * ra - l * l));
  const mx = a.x + (l * dx) / d;
  const my = a.y + (l * dy) / d;
  return [
    { x: mx + (h * dy) / d, y: my - (h * dx) / d },
    { x: mx - (h * dy) / d, y: my + (h * dx) / d },
  ];
}

/**
 * @param items  [{ id, r }] — r is the radius in px
 * @param width  container width in px
 * @returns { circles: [{ id, x, y, r }], height }
 */
export function pack(items, width) {
  const sorted = [...items].sort((a, b) => b.r - a.r);
  const cx = width / 2;
  const placed = [];
  const score = (p) => ((p.x - cx) * 0.45) ** 2 + p.y ** 2;
  for (const it of sorted) {
    if (!placed.length) {
      placed.push({ ...it, x: cx, y: 0 });
      continue;
    }
    let best = null;
    const consider = (pos) => {
      const c = { ...it, ...pos };
      if (!fits(c, placed, width)) return;
      const s = score(c);
      if (!best || s < best.s) best = { c, s };
    };
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) tangentTo(placed[i], placed[j], it.r).forEach(consider);
      // touching one circle, at twelve angles: covers edges and the very first neighbours
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const d = placed[i].r + it.r + GAP;
        consider({ x: placed[i].x + Math.cos(a) * d, y: placed[i].y + Math.sin(a) * d });
      }
    }
    // the width is full: fall back to the first free spot below everything
    if (!best) {
      const bottom = Math.max(...placed.map((p) => p.y + p.r));
      for (let x = it.r; x <= width - it.r && !best; x += 4) consider({ x, y: bottom + it.r + GAP });
      if (!best) best = { c: { ...it, x: cx, y: bottom + it.r + GAP } };
    }
    placed.push(best.c);
  }
  if (!placed.length) return { circles: [], height: 0 };
  const top = Math.min(...placed.map((p) => p.y - p.r));
  const bottom = Math.max(...placed.map((p) => p.y + p.r));
  return { circles: placed.map((p) => ({ ...p, y: p.y - top })), height: bottom - top };
}

/** Small deterministic random numbers (same dots on every visit). */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Tiny decorative dots dropped into the gaps between company circles. */
export function fillDots(circles, width, height, count = 90, seed = 7) {
  const rnd = seeded(seed);
  const dots = [];
  const all = [...circles];
  for (let tries = 0; tries < count * 40 && dots.length < count; tries++) {
    const r = 3 + rnd() * 11;
    const c = { x: r + rnd() * (width - 2 * r), y: r + rnd() * (height - 2 * r), r };
    if (fits(c, all, width)) {
      dots.push({ ...c, tone: Math.floor(rnd() * 4) });
      all.push(c);
    }
  }
  return dots;
}
