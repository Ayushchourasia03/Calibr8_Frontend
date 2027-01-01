import { useEffect, useRef } from 'react';

/*
 * Landing backdrop: a field of dial needles, like the one in the logo. They drift on a slow
 * current, turn towards the pointer, and snap to the logo's 70% angle as waves pass through.
 * They fade out behind anything marked data-quiet, so text stays clean.
 * Decorative. Draws one still frame under prefers-reduced-motion and sleeps in hidden tabs.
 */

const REST = -Math.PI / 5; // the logo needle's angle
const GAP = 40;
const LEN = 12;
const WAVE_EVERY = 5200;
const WAVE_SPEED = 0.34; // px per ms
const WAVE_WIDTH = 110;
const REACH = 190; // how far the pointer pulls

export function CalibrationField({ paused = false }) {
  const ref = useRef(null);
  const held = useRef(paused);
  const wake = useRef(null);
  useEffect(() => { held.current = paused; wake.current?.(); }, [paused]);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext?.('2d');
    if (!ctx) return undefined;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let needles = [];
    let waves = [];
    let nextWave = 600;
    let clock = 0;
    let last = 0;
    let raf = 0;
    let ink = '';
    let hit = '';
    const pointer = { x: -9999, y: -9999 };

    const colours = () => {
      const css = getComputedStyle(document.documentElement);
      ink = css.getPropertyValue('--fg').trim() || '#888';
      hit = css.getPropertyValue('--success').trim() || ink;
    };
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      needles = [];
      for (let y = GAP / 2; y < h + GAP; y += GAP) for (let x = GAP / 2; x < w + GAP; x += GAP) needles.push({ x, y, a: REST, glow: 0, show: 1 });
    };
    // Needles are grouped by brightness so each frame is a handful of strokes, not a thousand
    const STEPS = 10;
    const buckets = { ink: [], hit: [] };
    const add = (set, n, alpha, len) => {
      const k = Math.min(STEPS, Math.round(alpha * STEPS * 2)); // brightness tops out at 0.5 for ink, 1 for hits
      if (k < 1) return;
      const path = (buckets[set][k] ??= new Path2D());
      const dx = Math.cos(n.a) * len;
      const dy = Math.sin(n.a) * len;
      path.moveTo(n.x - dx * 0.35, n.y - dy * 0.35);
      path.lineTo(n.x + dx * 0.65, n.y + dy * 0.65);
    };
    const paint = (set, colour, top) => {
      ctx.strokeStyle = colour;
      buckets[set].forEach((path, k) => { ctx.globalAlpha = (k / STEPS) * top; ctx.stroke(path); });
      buckets[set] = [];
    };
    const draw = (dt) => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1.75;
      ctx.lineCap = 'round';
      const calm = window.scrollY > h * 0.7 ? 0.55 : 1; // quieter behind the reading sections
      const ease = 1 - Math.exp(-dt / 170);
      const quiet = [];
      for (const el of document.querySelectorAll('[data-quiet]')) {
        const r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < h) quiet.push(r);
      }
      for (const n of needles) {
        const covered = quiet.some((r) => n.x > r.left - 14 && n.x < r.right + 14 && n.y > r.top - 10 && n.y < r.bottom + 10);
        n.show += ((covered ? 0 : 1) - n.show) * (still || held.current ? 1 : Math.min(1, ease * 2.5));
        if (n.show < 0.02) continue;
        let to = Math.sin(n.x * 0.0042 + clock * 0.00022) * 1.5 + Math.cos(n.y * 0.0055 - clock * 0.00017) * 1.5;
        let glow = 0;
        for (const v of waves) {
          const d = Math.abs(Math.hypot(n.x - v.x, n.y - v.y) - v.r);
          if (d < WAVE_WIDTH) glow = Math.max(glow, (1 - d / WAVE_WIDTH) * v.power);
        }
        if (glow > 0.05) to = REST;
        const px = pointer.x - n.x;
        const py = pointer.y - n.y;
        const near = Math.hypot(px, py);
        let pull = 0;
        if (near < REACH) { pull = 1 - near / REACH; to = Math.atan2(py, px); }
        // shortest way round
        const turn = Math.atan2(Math.sin(to - n.a), Math.cos(to - n.a));
        n.a += still ? 0 : turn * (glow > 0.05 ? Math.min(1, ease * 2.2) : ease);
        n.glow += (glow - n.glow) * Math.min(1, ease * 1.6);
        add('ink', n, (0.2 + pull * 0.3) * calm * n.show, LEN + pull * 5);
        if (n.glow > 0.04) add('hit', n, n.glow * calm * n.show * 0.5, LEN + n.glow * 6);
      }
      paint('ink', ink, 0.5);
      paint('hit', hit, 1);
      ctx.globalAlpha = 1;
    };
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (last && now - last < 30) return; // slow drift: about 30 frames a second is plenty
      const dt = Math.min(now - (last || now), 60);
      last = now;
      clock += dt;
      if (clock > nextWave) {
        nextWave = clock + WAVE_EVERY;
        waves.push({ x: w * (0.1 + Math.random() * 0.8), y: h * Math.random() * 0.5, r: 0, power: 1 });
      }
      const far = Math.hypot(w, h);
      for (const v of waves) { v.r += dt * WAVE_SPEED; v.power = Math.max(0, 1 - v.r / far); }
      waves = waves.filter((v) => v.power > 0.02);
      draw(dt);
    };
    const play = () => { cancelAnimationFrame(raf); last = 0; if (!still && !held.current && !document.hidden) raf = requestAnimationFrame(frame); };
    const resize = () => { size(); if (still || held.current) draw(0); };
    // Not animating: redraw on scroll only, so the needles still clear from behind text
    let queued = 0;
    const scrolled = () => { if ((still || held.current) && !queued) queued = requestAnimationFrame(() => { queued = 0; draw(0); }); };
    wake.current = play;
    const move = (e) => { if (e.pointerType !== 'touch') { pointer.x = e.clientX; pointer.y = e.clientY; } };
    const leave = () => { pointer.x = -9999; pointer.y = -9999; };
    const press = (e) => { if (!held.current && waves.length < 4) waves.push({ x: e.clientX, y: e.clientY, r: 0, power: 1 }); };
    const theme = new MutationObserver(() => { colours(); if (still || held.current) draw(0); });

    colours();
    size();
    if (still) draw(0);
    play();
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-skin'] });
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', scrolled, { passive: true });
    document.addEventListener('visibilitychange', play);
    if (!still) {
      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('pointerdown', press, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
    }
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(queued);
      window.removeEventListener('scroll', scrolled);
      wake.current = null;
      theme.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', play);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', press);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 size-full" />;
}
