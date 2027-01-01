import { useEffect, useRef } from 'react';

/*
 * The small moving things in a theme's scene: needles, snow, petals, bubbles, stars, pixels, motes.
 * One canvas, about 30 frames a second, asleep in hidden tabs. When `still`, it draws a single frame.
 */
const rnd = (a, b) => a + Math.random() * (b - a);
const wrap = (v, lo, hi) => (v < lo ? hi : v > hi ? lo : v);

const KINDS = {
  snow: {
    every: 20000,
    make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(1, 3.6), p: rnd(0, 6) }),
    step: (s, dt, t, w, h) => { s.y = wrap(s.y + s.r * dt * 0.012, -10, h + 10); s.x = wrap(s.x + Math.sin(t / 1600 + s.p) * 0.35 + 0.12, -10, w + 10); },
    draw: (c, s) => { c.globalAlpha = 0.25 + s.r * 0.16; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); },
  },
  petals: {
    every: 42000,
    make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(5, 11), p: rnd(0, 6), a: rnd(0, 6), c: Math.random() }),
    step: (s, dt, t, w, h) => { s.y = wrap(s.y + (12 + s.r * 2.2) * dt * 0.001, -20, h + 20); s.x = wrap(s.x - (9 + Math.sin(t / 1100 + s.p) * 14) * dt * 0.001, -20, w + 20); s.a += dt * 0.0007; },
    draw: (c, s, t, ink) => {
      c.save(); c.translate(s.x, s.y); c.rotate(s.a); c.scale(1, 0.55 + Math.sin(t / 900 + s.p) * 0.35);
      c.globalAlpha = 0.72; c.fillStyle = s.c > 0.5 ? ink.b : ink.a;
      c.beginPath(); c.moveTo(0, s.r); c.bezierCurveTo(-s.r, s.r * 0.3, -s.r * 0.75, -s.r, -s.r * 0.12, -s.r * 0.92); c.lineTo(0, -s.r * 0.62); c.lineTo(s.r * 0.12, -s.r * 0.92); c.bezierCurveTo(s.r * 0.75, -s.r, s.r, s.r * 0.3, 0, s.r); c.fill(); c.restore();
    },
  },
  bubbles: {
    every: 62000,
    make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(7, 38), p: rnd(0, 6), c: Math.random() }),
    step: (s, dt, t, w, h) => { s.y = wrap(s.y - (6 + 150 / s.r) * dt * 0.001, -50, h + 50); s.x += Math.sin(t / 2200 + s.p) * 0.18; },
    draw: (c, s, t, ink) => {
      const g = c.createRadialGradient(s.x - s.r * 0.35, s.y - s.r * 0.4, s.r * 0.1, s.x, s.y, s.r);
      g.addColorStop(0, 'rgba(255,255,255,.65)'); g.addColorStop(0.35, 'rgba(255,255,255,.06)'); g.addColorStop(0.8, 'rgba(255,255,255,0)'); g.addColorStop(0.93, s.c < 0.33 ? ink.a : s.c < 0.66 ? ink.b : ink.d); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha = 0.5; c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
    },
  },
  stars: {
    every: 9000,
    make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(0.5, 1.7), p: rnd(0, 6), c: Math.random() }),
    step: (s, dt, t, w) => { s.x = wrap(s.x - s.r * dt * 0.0032, -4, w + 4); },
    draw: (c, s, t, ink) => { c.globalAlpha = 0.45 + Math.sin(t / 700 + s.p) * 0.3; c.fillStyle = s.c > 0.85 ? ink.a : s.c > 0.72 ? ink.b : ink.fg; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); },
    // now and then, a shooting star
    extra: (c, t, w, h, ink) => {
      const k = (t % 7000) / 900;
      if (k > 1) return;
      const n = Math.floor(t / 7000);
      const x = w * (0.35 + ((n * 37) % 60) / 100) - k * 320;
      const y = h * (0.06 + ((n * 23) % 30) / 100) + k * 130;
      const g = c.createLinearGradient(x, y, x + 120, y - 49);
      g.addColorStop(0, ink.fg); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha = Math.sin(k * Math.PI); c.strokeStyle = g; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 120, y - 49); c.stroke();
    },
  },
  motes: {
    every: 26000,
    make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(1, 2.8), p: rnd(0, 6) }),
    step: (s, dt, t, w, h) => { s.y = wrap(s.y - (5 + s.r * 4) * dt * 0.001, -10, h + 10); s.x += Math.sin(t / 1900 + s.p) * 0.28; },
    draw: (c, s, t, ink) => { const k = 0.5 + Math.sin(t / 620 + s.p) * 0.45; c.fillStyle = ink.b; c.globalAlpha = k * 0.2; c.beginPath(); c.arc(s.x, s.y, s.r * 3.6, 0, 7); c.fill(); c.globalAlpha = k * 0.9; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); },
  },
  pixels: {
    every: 34000,
    make: (w, h) => ({ x: Math.round(rnd(0, w) / 12) * 12, y: rnd(0, h), r: Math.random() > 0.7 ? 6 : 3, p: rnd(0, 6), c: Math.random() }),
    step: (s, dt, t, w, h) => { s.y = wrap(s.y - (10 + s.r * 3) * dt * 0.001, -10, h + 10); },
    draw: (c, s, t, ink) => { c.globalAlpha = Math.sin(t / 420 + s.p) > -0.2 ? 0.5 : 0.12; c.fillStyle = s.c > 0.7 ? ink.d : ink.a; c.fillRect(s.x, Math.round(s.y / 3) * 3, s.r, s.r); },
  },
};

const REST = -Math.PI / 5; // the logo needle's angle
const GAP = 46;

/** The default look: the logo's needle, hundreds of times. They drift, and turn towards the pointer. */
function needles(c, list, t, dt, ptr, ink, still) {
  c.strokeStyle = ink.fg; c.lineWidth = 1.5; c.lineCap = 'round';
  const near = [];
  c.globalAlpha = ink.light ? 0.1 : 0.12;
  c.beginPath();
  const line = (s, len) => { const x = Math.cos(s.a) * len; const y = Math.sin(s.a) * len; c.moveTo(s.x - x * 0.4, s.y - y * 0.4); c.lineTo(s.x + x * 0.6, s.y + y * 0.6); };
  for (const s of list) {
    const d = Math.hypot(ptr.x - s.x, ptr.y - s.y);
    const to = d < 170 ? Math.atan2(ptr.y - s.y, ptr.x - s.x) : REST + Math.sin(s.x * 0.004 + t * 0.00025) * 0.7 + Math.cos(s.y * 0.005 - t * 0.0002) * 0.7;
    s.a = still ? to : s.a + Math.atan2(Math.sin(to - s.a), Math.cos(to - s.a)) * Math.min(1, dt / 180);
    if (d < 170) near.push([s, 1 - d / 170]);
    else line(s, 11);
  }
  c.stroke();
  for (const [s, k] of near) { c.globalAlpha = 0.12 + k * 0.38; c.beginPath(); line(s, 11 + k * 6); c.stroke(); }
}

export function Particles({ kind, still, skin }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext?.('2d');
    if (!c) return undefined;
    const K = KINDS[kind];
    let w = 0; let h = 0; let list = []; let raf = 0; let last = 0; let t = 2200; let ink = {};
    const ptr = { x: -9999, y: -9999 };
    const colours = () => {
      const css = getComputedStyle(document.documentElement);
      const v = (n) => css.getPropertyValue(n).trim() || '#888';
      ink = { fg: v('--fg'), a: v('--accent'), b: v('--accent-2'), d: v('--accent-3'), light: document.documentElement.dataset.theme === 'light' };
    };
    const draw = (dt) => {
      c.clearRect(0, 0, w, h);
      if (!K) needles(c, list, t, dt, ptr, ink, still);
      else { c.fillStyle = ink.light ? ink.a : ink.fg; for (const s of list) { if (dt) K.step(s, dt, t, w, h); K.draw(c, s, t, ink); } if (!still) K.extra?.(c, t, w, h, ink); }
      c.globalAlpha = 1;
    };
    const size = () => {
      const box = canvas.getBoundingClientRect();
      if (Math.round(box.width) === w && Math.round(box.height) === h) return;
      w = Math.round(box.width); h = Math.round(box.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = w * dpr; canvas.height = h * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      list = [];
      if (K) for (let i = Math.min(150, Math.round((w * h) / K.every)); i > 0; i -= 1) list.push(K.make(w, h));
      else for (let y = GAP / 2; y < h; y += GAP) for (let x = GAP / 2; x < w; x += GAP) list.push({ x, y, a: REST });
      draw(0);
    };
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (last && now - last < 30) return;
      const dt = Math.min(now - (last || now), 60);
      last = now; t += dt;
      draw(dt);
    };
    const play = () => { cancelAnimationFrame(raf); last = 0; if (!still && !document.hidden) raf = requestAnimationFrame(frame); };
    const move = (e) => { if (e.pointerType === 'touch') return; const b = canvas.getBoundingClientRect(); ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; };
    const theme = new MutationObserver(() => { colours(); if (still) draw(0); });
    colours(); size(); play();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(size);
    ro?.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-skin'] });
    document.addEventListener('visibilitychange', play);
    if (!K && !still) window.addEventListener('pointermove', move, { passive: true });
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); theme.disconnect(); document.removeEventListener('visibilitychange', play); window.removeEventListener('pointermove', move); };
  }, [kind, still, skin]);
  return <canvas ref={ref} className="absolute inset-0 size-full" />;
}
