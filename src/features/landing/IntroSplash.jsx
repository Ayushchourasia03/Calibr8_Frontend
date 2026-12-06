import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';

/**
 * Calibr8 brand intro — monochrome. "Every structure you practise builds the one who gets placed."
 *
 * Seven nodes are the whole cast. They never disappear; they re-form into each structure:
 *
 *   0.12s  TREE         A binary tree builds level-by-level (BFS order), nodes pop with ripples.
 *   0.86s  ARRAY        Nodes square off into a contiguous array in BFS order (the heap layout of
 *                       that same tree), indices 0–6 appear, a pointer scans the cells.
 *   1.68s  LINKED LIST  Cells spread apart, "head" appears, next-pointers draw node to node.
 *   2.24s  STACK        Nodes are pushed one at a time: rise, become plates, drop into the stack.
 *   3.08s  QUEUE        The stack tips into a horizontal tube; front dequeues and re-enqueues.
 *   4.00s  THE DESK     The seven nodes become the building blocks of a student at a computer:
 *                       desk top, CPU tower, chair seat, monitor, thigh, torso — and finally the
 *                       head. Legs, chair, cables and the arm draw in around them.
 *   5.05s  TYPING       The arm taps the keyboard; "{ }" and "</>" float up off the screen,
 *                       then a ✓ badge pops and stays.
 *   5.85s  LOCK         Scene settles and lifts; "Calibrate" rises, "ate" collapses and an ∞
 *                       rotates upright into "8" → "Calibr8". Tagline tracks in.
 *   7.40s  REVEAL       Content dips, a white seam draws across the middle of the screen, and
 *                       the two halves part like a curtain onto the landing page.
 *   8.30s  DONE         Overlay removed in the same frame the curtain ends (animationend + flushSync).
 *
 * Structures/scene run on one requestAnimationFrame clock writing SVG attributes directly
 * (no React re-renders); lock-up, wordmark and exit run on CSS. Everything reads from `T`.
 *
 *   - Black & white only: pure #FFF on #000, second tone = 50% white. Change --ink / color in CSS.
 *   - prefers-reduced-motion: never shown. Optional `oncePerSession`.
 *   - Skippable with any key or a tap/click anywhere.
 *   - `useIntroPhase()` → 'intro' | 'revealing' | 'done' for syncing the landing entrance.
 */

/* ───────────────────── Timeline (ms) — single source of truth ───────────────────── */
const T = {
  node: [120, 250, 290, 400, 440, 480, 520], // tree nodes, BFS order
  array: 860,
  arrDur: 420,
  arrStagger: 30,
  scan: 1300,
  scanStep: 38,
  list: 1680,
  listDur: 420,
  listStagger: 30,
  stack: 2240,
  pushStagger: 60,
  pushRise: 180,
  pushDrop: 280,
  queue: 3080,
  queueDur: 420,
  queueStagger: 25,
  shift: 3620,
  shiftDur: 360,
  scene: 4000,
  sceneDur: 560,
  sceneStagger: 70,
  type: 5050,
  lock: 5850,
  lift: 5870,
  liftDur: 700,
  letters: 5930,
  letterStep: 30,
  letterDur: 560,
  morph: 6530,
  morphDur: 460,
  eight: 6590,
  eightDur: 600,
  tag: 6710,
  tagDur: 600,
  exit: 7400,
  exitDur: 900,
};
const SKIP_MS = 340;

export const INTRO_DURATION_MS = T.exit + T.exitDur;
export const INTRO_REVEAL_EVENT = 'calibr8:intro-reveal';
export const INTRO_DONE_EVENT = 'calibr8:intro-done';
const SEEN_KEY = 'calibr8:intro-seen';

/* ─────────────────────────────── Easing ─────────────────────────────── */
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sx(t) - x;
      if (Math.abs(err) < 1e-5) return sy(t);
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0, hi = 1;
    t = x;
    for (let i = 0; i < 24; i++) {
      if (sx(t) < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}
const E = {
  io: bezier(0.65, 0, 0.35, 1),
  out: bezier(0.2, 0.8, 0.2, 1),
  in: bezier(0.7, 0, 0.84, 0),
  back: (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2,
  lin: (p) => p,
};

/** Evaluate sorted segments {at, dur, ease, to:{...}} on top of `init` at time t. */
function resolve(init, segs, t) {
  const st = { ...init };
  for (const sg of segs) {
    if (t < sg.at) break;
    const p = sg.dur > 0 ? Math.min(1, (t - sg.at) / sg.dur) : 1;
    if (p >= 1) {
      Object.assign(st, sg.to);
      continue;
    }
    const e = sg.ease(p);
    for (const k in sg.to) st[k] += (sg.to[k] - st[k]) * e;
  }
  return st;
}
const seg = (at, dur, ease, to) => ({ at, dur, ease: E[ease] ?? E.lin, to });

/* ─────────────────────────────── Layouts (viewBox 0 0 200 200) ─────────────────────────────── */
const N = 7;
const TREE_POS = [[100, 50], [60, 95], [140, 95], [40, 140], [80, 140], [120, 140], [160, 140]];
const EDGES = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
const ARRAY_X = (i) => 100 + (i - 3) * 24;
const LIST_X = (i) => 100 + (i - 3) * 28;
const STACK_Y = (i) => 142 - i * 14;
const QUEUE_X = (i) => 100 + (i - 3) * 18;
const SHADE = (i) => 0.38 + (0.62 * i) / 6; // greyscale ramp across the seven nodes
const CAPTION_Y = 182;
const DIM = 0.5; // the "second tone" of the pictogram (chair, monitor)

/**
 * The scene: a student at a desk, facing right. The seven nodes become these blocks
 * (center x/y, size, corner radius, rotation, alpha). Order = assembly order below.
 */
const SCENE_TOKENS = [
  { x: 62, y: 49, w: 26, h: 26, rx: 13, rot: 0, a: 1 }, //      0 head
  { x: 61.5, y: 93, w: 21, h: 58, rx: 10, rot: 0, a: 1 }, //    1 torso
  { x: 78, y: 116, w: 46, h: 14, rx: 7, rot: 0, a: 1 }, //      2 thigh
  { x: 130.5, y: 96.5, w: 67, h: 5, rx: 1.5, rot: 0, a: 1 }, // 3 desk top
  { x: 132.5, y: 70, w: 7, h: 42, rx: 2.5, rot: 16, a: DIM }, //    4 monitor panel
  { x: 135.5, y: 146.5, w: 35, h: 35, rx: 2.5, rot: 0, a: 1 }, // 5 CPU tower
  { x: 63, y: 125.5, w: 44, h: 7, rx: 3.5, rot: 0, a: DIM }, // 6 chair seat
];
const SCENE_ORDER = [3, 5, 6, 4, 2, 1, 0]; // desk → tower → seat → monitor → thigh → torso → head

// The rest of the pictogram (shared with the static logo).
const SCENE_BACK = [
  { kind: 'rect', x: 34, y: 70, w: 13, h: 56, rx: 6, a: DIM }, //  chair back
  { kind: 'rect', x: 60, y: 129, w: 7, h: 19, rx: 1, a: DIM }, //  chair stem
  { kind: 'rect', x: 44, y: 148, w: 39, h: 5, rx: 2.5, a: DIM }, // chair base
  { kind: 'circle', cx: 47.5, cy: 157.5, r: 3.5, a: DIM }, //      wheel
  { kind: 'circle', cx: 79.5, cy: 157.5, r: 3.5, a: DIM }, //      wheel
  { kind: 'rect', x: 88, y: 112, w: 13, h: 50, rx: 6, a: 1 }, //   shin
  { kind: 'rect', x: 106, y: 99, w: 4, h: 63, rx: 1, a: 1 }, //    desk leg
  { kind: 'rect', x: 156, y: 99, w: 4, h: 63, rx: 1, a: 1 }, //    desk leg
  { kind: 'rect', x: 106, y: 90, w: 15, h: 4, rx: 1.5, a: 1 }, //  keyboard
];
const STAND_D = 'M136 76L155 91V94';
const CABLES_D = ['M124 99C124 110 128 114 126 129', 'M132 99C132 109 128 115 131 129', 'M146 99C146 109 151 114 149 129'];
const ARM_D = 'M60 76L82 87H104';
const TOWER_CUTS = [
  { x: 123, y: 135, w: 24, h: 4.5, rx: 1 },
  { x: 123, y: 155, w: 6, h: 4, rx: 1 },
];
const BADGE = { x: 160, y: 33 };

/* ─────────────────────────────── Token (node) timelines ─────────────────────────────── */
const TOKEN_INIT = TREE_POS.map(([x, y]) => ({ x, y, w: 12, h: 12, rx: 6, s: 0, o: 1, a: 1, rot: 0 }));
const TOKEN_SEGS = TREE_POS.map((_, i) => {
  const base = SHADE(i);
  const s = [
    // tree: pop in
    seg(T.node[i], 460, 'back', { s: 1 }),
    // array: square cells in BFS order (heap layout), greyscale ramp, a scan brightens each cell
    seg(T.array + i * T.arrStagger, T.arrDur, 'io', { x: ARRAY_X(i), y: 100, w: 22, h: 22, rx: 3.5, a: base }),
    seg(T.scan + i * T.scanStep, 130, 'out', { a: 1 }),
    seg(T.scan + i * T.scanStep + 130, 280, 'out', { a: base }),
    // linked list
    seg(T.list + i * T.listStagger, T.listDur, 'io', { x: LIST_X(i), w: 14, h: 12, rx: 3 }),
    // stack: push one at a time — rise as a plate, then drop into place
    seg(T.stack + i * T.pushStagger, T.pushRise, 'io', { x: 100, y: 28, w: 46, h: 11, rx: 2.5 }),
    seg(T.stack + i * T.pushStagger + T.pushRise, T.pushDrop, 'back', { y: STACK_Y(i) }),
    // queue: tip over into a horizontal tube
    seg(T.queue + i * T.queueStagger, T.queueDur, 'io', { x: QUEUE_X(i), y: 100, w: 14, h: 22, rx: 3 }),
  ];
  if (i === 0) {
    s.push(seg(T.shift, 200, 'in', { x: 22, o: 0 }));
    s.push(seg(T.shift + 200, 0, 'lin', { x: 182 }));
    s.push(seg(T.shift + 210, 280, 'out', { x: QUEUE_X(6), o: 1 }));
  } else {
    s.push(seg(T.shift + (i - 1) * 12, T.shiftDur, 'io', { x: QUEUE_X(i - 1) }));
  }
  // the desk scene
  const target = SCENE_TOKENS[i];
  const order = SCENE_ORDER.indexOf(i);
  const { x, y, w, h, rx, rot, a } = target;
  s.push(seg(T.scene + order * T.sceneStagger, T.sceneDur, i === 0 ? 'back' : 'io', { x, y, w, h, rx, rot, a }));
  return s.sort((p, q) => p.at - q.at);
});
const TOKEN_END = T.scene + 6 * T.sceneStagger + T.sceneDur;

/* ─────────────────────────────── Supporting graphics ─────────────────────────────── */
const fadeIn = (at, dur = 240) => seg(at, dur, 'out', { o: 1 });
const fadeOut = (at, dur = 200) => seg(at, dur, 'out', { o: 0 });
const draw = (at, dur, ease = 'out') => seg(at, dur, ease, { d: 1 });
const arrowL = (x, y) => `M${x - 2} ${y - 3.5}L${x - 6} ${y}L${x - 2} ${y + 3.5}`;
const SCENE_IN = T.scene + 6 * T.sceneStagger; // head is on its way

const CAPTIONS = [
  ['tree', 160, T.array - 40],
  ['array', T.array + 260, T.list - 40],
  ['linked list', T.list + 260, T.stack - 40],
  ['stack', T.stack + 200, T.queue - 40],
  ['queue', T.queue + 260, T.scene - 20],
];

// typing: three quick taps
const TAPS = [0, 1, 2].flatMap((k) => [
  seg(T.type + k * 170, 70, 'out', { y: 1.6 }),
  seg(T.type + k * 170 + 70, 100, 'out', { y: 0 }),
]);
const floatGlyph = (text, at) => ({
  tag: 'text', cls: 'c8-glyph', x: 0, y: 0, text, move: true, layer: 'front',
  init: { o: 0, x: 151, y: 46 },
  segs: [seg(at, 220, 'out', { o: 1 }), seg(at, 620, 'out', { y: 28 }), seg(at + 380, 240, 'out', { o: 0 })],
});

const DECOS = [
  /* ── structures ── */
  ...EDGES.map(([p, c]) => ({
    tag: 'path', cls: 'c8-line',
    d: `M${TREE_POS[p][0]} ${TREE_POS[p][1]}L${TREE_POS[c][0]} ${TREE_POS[c][1]}`,
    init: { d: 0, o: 1 },
    segs: [draw(T.node[c] - 60, 340), fadeOut(T.array - 40, 220)],
  })),
  ...Array.from({ length: N }, (_, i) => ({
    tag: 'text', cls: 'c8-label', x: ARRAY_X(i), y: 125, text: String(i),
    init: { o: 0 }, segs: [fadeIn(T.array + 300 + i * 30), fadeOut(T.list - 60)],
  })),
  {
    tag: 'path', cls: 'c8-line c8-strong', d: 'M0 -6L0 0M-3 -3L0 0L3 -3', move: true,
    init: { o: 0, x: ARRAY_X(0), y: 82 },
    segs: [fadeIn(T.scan - 80, 120), seg(T.scan, 6 * T.scanStep + 120, 'io', { x: ARRAY_X(6) }), fadeOut(T.scan + 6 * T.scanStep + 160, 160)],
  },
  {
    tag: 'text', cls: 'c8-label', x: LIST_X(0), y: 86, text: 'head',
    init: { o: 0 }, segs: [fadeIn(T.list + 300), fadeOut(T.stack)],
  },
  ...Array.from({ length: N - 1 }, (_, k) => {
    const a = LIST_X(k) + 9, b = LIST_X(k + 1) - 9;
    return {
      tag: 'path', cls: 'c8-line c8-strong', d: `M${a} 100H${b}M${b - 3.5} 97L${b} 100L${b - 3.5} 103`,
      init: { d: 0, o: 1 }, segs: [draw(T.list + 320 + k * 45, 220), fadeOut(T.stack, 180)],
    };
  }),
  {
    tag: 'path', cls: 'c8-wall', d: 'M71 40V150Q71 154 75 154H125Q129 154 129 150V40',
    init: { d: 0, o: 1 }, segs: [draw(T.stack, 460, 'io'), fadeOut(T.queue, 220)],
  },
  ...[86, 114].map((y) => ({
    tag: 'path', cls: 'c8-wall', d: `M30 ${y}H170`,
    init: { d: 0, o: 1 }, segs: [draw(T.queue + 120, 420, 'io'), fadeOut(T.scene, 200)],
  })),
  ...[[26, 10], [190, 176]].map(([a, b]) => ({
    tag: 'path', cls: 'c8-line c8-strong', d: `M${a} 100H${b}${arrowL(b, 100)}`,
    init: { d: 0, o: 1 }, segs: [draw(T.queue + 420, 260), fadeOut(T.scene, 200)],
  })),
  ...[['front', QUEUE_X(0)], ['rear', QUEUE_X(6)]].map(([text, x]) => ({
    tag: 'text', cls: 'c8-label', x, y: 127, text,
    init: { o: 0 }, segs: [fadeIn(T.queue + 380), fadeOut(T.scene, 200)],
  })),
  ...CAPTIONS.map(([text, inAt, outAt]) => ({
    tag: 'text', cls: 'c8-caption', x: 100, y: CAPTION_Y, text,
    init: { o: 0 }, segs: [fadeIn(inAt, 260), fadeOut(outAt, 180)],
  })),

  /* ── the desk scene: pieces that draw in around the seven nodes ── */
  ...SCENE_BACK.map((p, k) => ({
    tag: p.kind, cls: p.a < 1 ? 'c8-fill c8-dim' : 'c8-fill', ...p,
    init: { o: 0 }, segs: [fadeIn(T.scene + 260 + k * 45, 300)],
  })),
  {
    tag: 'path', cls: 'c8-stand', d: STAND_D,
    init: { d: 0, o: 1 }, segs: [draw(T.scene + 520, 320, 'io')],
  },
  ...CABLES_D.map((d, k) => ({
    tag: 'path', cls: 'c8-cable', d,
    init: { d: 0, o: 1 }, segs: [draw(T.scene + 560 + k * 70, 340, 'io')],
  })),
  ...TOWER_CUTS.map((r) => ({
    tag: 'rect', cls: 'c8-cut', ...r, layer: 'front',
    init: { o: 0 }, segs: [fadeIn(T.scene + 640, 260)],
  })),
  // the arm: a bg-coloured outline to separate it from the torso, then the arm itself
  {
    tag: 'path', cls: 'c8-arm-cut', d: ARM_D, layer: 'front', move: true,
    init: { d: 0, o: 1, x: 0, y: 0 }, segs: [draw(SCENE_IN + 300, 380, 'io'), ...TAPS],
  },
  {
    tag: 'path', cls: 'c8-arm', d: ARM_D, layer: 'front', move: true,
    init: { d: 0, o: 1, x: 0, y: 0 }, segs: [draw(SCENE_IN + 300, 380, 'io'), ...TAPS],
  },
  // output off the screen, then the ✓
  floatGlyph('{ }', T.type),
  floatGlyph('</>', T.type + 260),
  {
    tag: 'badge', layer: 'front', move: true,
    init: { o: 0, s: 0.3, x: BADGE.x, y: BADGE.y },
    segs: [seg(T.type + 560, 160, 'out', { o: 1 }), seg(T.type + 560, 460, 'back', { s: 1 })],
  },
  {
    tag: 'path', cls: 'c8-check', d: `M${BADGE.x - 3.2} ${BADGE.y + 0.2}L${BADGE.x - 0.8} ${BADGE.y + 2.6}L${BADGE.x + 3.6} ${BADGE.y - 2.4}`, layer: 'front',
    init: { d: 0, o: 1 }, segs: [draw(T.type + 700, 260)],
  },
].map((dc) => ({ ...dc, segs: dc.segs.sort((a, b) => a.at - b.at) }));

/* ─────────────────────── Phase store (for the landing page) ─────────────────────── */
let phase = 'intro';
const listeners = new Set();
function setPhase(next) {
  if (phase === next) return;
  phase = next;
  listeners.forEach((fn) => fn(next));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(next === 'done' ? INTRO_DONE_EVENT : INTRO_REVEAL_EVENT));
  }
}

/** 'intro' while the splash covers the page, 'revealing' during the curtain, 'done' after. */
export function useIntroPhase() {
  const [value, setValue] = useState(phase);
  useEffect(() => {
    setValue(phase);
    listeners.add(setValue);
    return () => listeners.delete(setValue);
  }, []);
  return value;
}

function shouldShow(oncePerSession) {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (oncePerSession) {
    try {
      if (window.sessionStorage.getItem(SEEN_KEY)) return false;
    } catch {
      /* storage blocked — just show it */
    }
  }
  return true;
}

/* ─────────────────────────────── Static logo ─────────────────────────────── */
/**
 * The final frame of the intro: a student at their computer. Single colour (inherits `color`),
 * with the second tone as 50% opacity and the arm/tower details knocked out with a mask,
 * so it works on any background.
 */
export function CalibrateMark({ size = 32, className, title = 'Calibr8', badge = false }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="28 26 142 142" className={className} role="img" aria-label={title}>
      <defs>
        <mask id={`${uid}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
          <rect width="200" height="200" fill="#fff" />
          <path d={ARM_D} fill="none" stroke="#000" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
          {TOWER_CUTS.map((r, k) => (
            <rect key={k} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.rx} fill="#000" />
          ))}
        </mask>
      </defs>
      <g fill="currentColor" mask={`url(#${uid}m)`}>
        {SCENE_BACK.map((p, k) =>
          p.kind === 'circle' ? (
            <circle key={k} cx={p.cx} cy={p.cy} r={p.r} fillOpacity={p.a} />
          ) : (
            <rect key={k} x={p.x} y={p.y} width={p.w} height={p.h} rx={p.rx} fillOpacity={p.a} />
          ),
        )}
        <path d={STAND_D} fill="none" stroke="currentColor" strokeOpacity={DIM} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        {CABLES_D.map((d) => (
          <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        ))}
        {SCENE_TOKENS.map((p, k) => (
          <rect
            key={k}
            x={p.x - p.w / 2}
            y={p.y - p.h / 2}
            width={p.w}
            height={p.h}
            rx={p.rx}
            fillOpacity={p.a}
            transform={p.rot ? `rotate(${p.rot} ${p.x} ${p.y})` : undefined}
          />
        ))}
      </g>
      <path d={ARM_D} fill="none" stroke="currentColor" strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
      {badge && (
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <circle cx={BADGE.x} cy={BADGE.y} r="7" strokeWidth="1.6" />
          <path d={`M${BADGE.x - 3.2} ${BADGE.y + 0.2}L${BADGE.x - 0.8} ${BADGE.y + 2.6}L${BADGE.x + 3.6} ${BADGE.y - 2.4}`} strokeWidth="1.8" />
        </g>
      )}
    </svg>
  );
}

/* ─────────────────────────────── Intro ─────────────────────────────── */
const ms = (n) => `${Math.round(n)}ms`;
const ROOT_VARS = Object.fromEntries(
  Object.entries(T)
    .filter(([, v]) => typeof v === 'number')
    .map(([k, v]) => [`--t-${k}`, ms(v)]),
);
const WORD = 'Calibrate';
const parseRGB = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);

export function IntroSplash({ onDone, oncePerSession = false }) {
  const [visible, setVisible] = useState(() => shouldShow(oncePerSession));
  const [skipping, setSkipping] = useState(false);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const rootRef = useRef(null);
  const tokRefs = useRef([]);
  const rectRefs = useRef([]);
  const decoRefs = useRef([]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    // Commit the unmount synchronously, in the same frame the exit animation ended.
    flushSync(() => setVisible(false));
    setPhase('done');
    onDoneRef.current?.();
  }, []);

  const skip = useCallback(() => {
    if (!doneRef.current) setSkipping(true);
  }, []);

  // Not shown at all (reduced motion / already seen) → announce immediately.
  useEffect(() => {
    if (!visible && !doneRef.current) {
      doneRef.current = true;
      setPhase('done');
      onDoneRef.current?.();
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return undefined;
    if (oncePerSession) {
      try {
        window.sessionStorage.setItem(SEEN_KEY, '1');
      } catch {
        /* ignore */
      }
    }
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    // Safety net only (e.g. background tab where animation events are throttled).
    const safety = setTimeout(finish, INTRO_DURATION_MS + 600);
    const onKey = (e) => {
      if (e.key === 'Tab' || e.metaKey || e.ctrlKey || e.altKey) return;
      skip();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(safety);
      window.removeEventListener('keydown', onKey);
      root.style.overflow = prevOverflow;
    };
  }, [visible, oncePerSession, finish, skip]);

  useEffect(() => {
    if (!skipping) return undefined;
    setPhase('revealing');
    const t = setTimeout(finish, SKIP_MS + 200);
    return () => clearTimeout(t);
  }, [skipping, finish]);

  // Structures + scene: one rAF clock, direct attribute writes.
  useLayoutEffect(() => {
    if (!visible || !rootRef.current) return undefined;
    const fg = parseRGB(getComputedStyle(rootRef.current).color);
    const FG = `rgb(${(fg.length === 3 ? fg : [238, 241, 255]).join(',')})`;
    const f = (n) => n.toFixed(2);

    const render = (t) => {
      for (let i = 0; i < N; i++) {
        const g = tokRefs.current[i];
        const r = rectRefs.current[i];
        if (!g || !r) continue;
        const s = resolve(TOKEN_INIT[i], TOKEN_SEGS[i], t);
        g.setAttribute('transform', `translate(${f(s.x)} ${f(s.y)}) rotate(${f(s.rot)}) scale(${s.s.toFixed(3)})`);
        g.setAttribute('opacity', s.o.toFixed(3));
        r.setAttribute('x', f(-s.w / 2));
        r.setAttribute('y', f(-s.h / 2));
        r.setAttribute('width', f(s.w));
        r.setAttribute('height', f(s.h));
        r.setAttribute('rx', f(Math.min(s.rx, s.w / 2, s.h / 2)));
        r.setAttribute('fill', FG);
        r.setAttribute('fill-opacity', s.a.toFixed(3));
      }
      for (let k = 0; k < DECOS.length; k++) {
        const el = decoRefs.current[k];
        if (!el) continue;
        const dc = DECOS[k];
        const s = resolve(dc.init, dc.segs, t);
        el.setAttribute('opacity', s.o.toFixed(3));
        if (s.d !== undefined) el.setAttribute('stroke-dashoffset', (1 - s.d).toFixed(4));
        if (dc.move) {
          el.setAttribute('transform', `translate(${f(s.x)} ${f(s.y)})${s.s !== undefined ? ` scale(${s.s.toFixed(3)})` : ''}`);
        }
      }
    };

    const t0 = performance.now();
    let raf = 0;
    const end = Math.max(TOKEN_END, T.type + 1200) + 300;
    const frame = (now) => {
      const t = now - t0;
      render(t);
      if (t < end) raf = requestAnimationFrame(frame);
    };
    render(0);
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [visible]);

  const isExit = (e) =>
    e.animationName === 'c8-exit-split' || (e.animationName === 'c8-exit-skip' && e.target === e.currentTarget);

  if (!visible || typeof document === 'undefined') return null;

  const renderDeco = (dc, k) => {
    const common = {
      ref: (el) => {
        decoRefs.current[k] = el;
      },
      className: dc.cls,
      opacity: dc.init.o,
    };
    const moveT = dc.move ? `translate(${dc.init.x} ${dc.init.y})${dc.init.s !== undefined ? ` scale(${dc.init.s})` : ''}` : undefined;
    switch (dc.tag) {
      case 'text':
        return (
          <text key={k} {...common} x={dc.x} y={dc.y} textAnchor="middle" transform={moveT}>
            {dc.text}
          </text>
        );
      case 'circle':
        return <circle key={k} {...common} cx={dc.cx} cy={dc.cy} r={dc.r} />;
      case 'rect':
        return <rect key={k} {...common} x={dc.x} y={dc.y} width={dc.w} height={dc.h} rx={dc.rx} />;
      case 'badge':
        return <circle key={k} {...common} className="c8-badge" cx="0" cy="0" r="7" transform={moveT} />;
      default: {
        const drawable = dc.init.d !== undefined;
        return (
          <path
            key={k}
            {...common}
            d={dc.d}
            pathLength={drawable ? 1 : undefined}
            strokeDasharray={drawable ? 1 : undefined}
            strokeDashoffset={drawable ? 1 : undefined}
            transform={moveT}
          />
        );
      }
    }
  };

  return createPortal(
    <div
      ref={rootRef}
      className={`c8-root${skipping ? ' c8-skip' : ''}`}
      style={ROOT_VARS}
      role="status"
      aria-live="polite"
      onPointerDown={skip}
      onAnimationStart={(e) => e.animationName === 'c8-exit-split' && setPhase('revealing')}
      onAnimationEnd={(e) => isExit(e) && finish()}
    >
      <style>{CSS}</style>
      <span className="c8-sr">Loading Calibr8</span>
      <div className="c8-panel c8-panel-top" aria-hidden="true" />
      <div className="c8-panel c8-panel-bottom" aria-hidden="true" />
      <div className="c8-seam" aria-hidden="true" />

      <div className="c8-through">
        <div className="c8-lockup">
          <svg className="c8-svg" viewBox="0 0 200 200" aria-hidden="true">
            <g className="c8-bump">
              {DECOS.map((dc, k) => (dc.layer === 'front' ? null : renderDeco(dc, k)))}

              {/* Tree ripples (one-shot, CSS) */}
              {TREE_POS.map(([x, y], i) => (
                <circle key={i} className="c8-ripple" cx={x} cy={y} r="6" style={{ '--d': ms(T.node[i]) }} />
              ))}

              {/* The seven nodes */}
              {TOKEN_INIT.map((s, i) => (
                <g
                  key={i}
                  ref={(el) => {
                    tokRefs.current[i] = el;
                  }}
                  transform={`translate(${s.x} ${s.y}) scale(0)`}
                >
                  <rect
                    ref={(el) => {
                      rectRefs.current[i] = el;
                    }}
                    x={-s.w / 2}
                    y={-s.h / 2}
                    width={s.w}
                    height={s.h}
                    rx={s.rx}
                    fill="currentColor"
                  />
                </g>
              ))}

              {DECOS.map((dc, k) => (dc.layer === 'front' ? renderDeco(dc, k) : null))}
            </g>
          </svg>

          <div className="c8-below" aria-hidden="true">
            <div className="c8-word">
              {WORD.slice(0, 6)
                .split('')
                .map((ch, i) => (
                  <Letter key={i} ch={ch} i={i} />
                ))}
              <span className="c8-ate">
                {WORD.slice(6)
                  .split('')
                  .map((ch, i) => (
                    <Letter key={i} ch={ch} i={i + 6} />
                  ))}
              </span>
              <span className="c8-eight">8</span>
            </div>
            <div className="c8-tag">DSA · Interviews · Placements</div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Letter({ ch, i }) {
  return (
    <span className="c8-cw">
      <span className="c8-ch" style={{ '--d': ms(T.letters + i * T.letterStep) }}>
        {ch}
      </span>
    </span>
  );
}

/* ─────────────────────────────── Styles ─────────────────────────────── */
const CSS = `
.c8-root{position:fixed;inset:0;z-index:100;display:grid;place-items:center;overflow:hidden;
  color:#FFFFFF;-webkit-user-select:none;user-select:none;cursor:default;
  -webkit-tap-highlight-color:transparent;
  --ink:#000000;--lift:clamp(32px,7vmin,60px);--mark:clamp(160px,36vmin,280px);
  --e-out:cubic-bezier(.2,.8,.2,1);--e-io:cubic-bezier(.65,0,.35,1);--e-in:cubic-bezier(.7,0,.84,0)}
.c8-root *{box-sizing:border-box}
.c8-root.c8-skip{animation:c8-exit-skip ${SKIP_MS}ms var(--e-out) forwards}
@keyframes c8-exit-skip{to{opacity:0;transform:scale(1.03)}}

/* Exit: content dips, a seam draws across, the two halves part */
.c8-panel{position:absolute;left:0;right:0;height:50.5%;background:var(--ink)}
.c8-panel-top{top:0;animation:c8-split-top var(--t-exitDur) linear var(--t-exit) forwards}
.c8-panel-bottom{bottom:0;animation:c8-exit-split var(--t-exitDur) linear var(--t-exit) forwards}
@keyframes c8-split-top{0%,38%{transform:translateY(0);animation-timing-function:cubic-bezier(.76,0,.24,1)}100%{transform:translateY(-101%)}}
@keyframes c8-exit-split{0%,38%{transform:translateY(0);animation-timing-function:cubic-bezier(.76,0,.24,1)}100%{transform:translateY(101%)}}
.c8-seam{position:absolute;left:0;right:0;top:50%;height:1px;margin-top:-.5px;background:currentColor;
  transform:scaleX(0);opacity:0;animation:c8-seam var(--t-exitDur) linear var(--t-exit) forwards}
@keyframes c8-seam{0%,10%{transform:scaleX(0);opacity:1;animation-timing-function:cubic-bezier(.65,0,.35,1)}
  38%{transform:scaleX(1);opacity:1}62%{transform:scaleX(1);opacity:0}100%{transform:scaleX(1);opacity:0}}

/* Lockup */
.c8-through{position:relative;transform-origin:50% 50%;animation:c8-through var(--t-exitDur) linear var(--t-exit) forwards}
@keyframes c8-through{0%{transform:scale(1);opacity:1;animation-timing-function:cubic-bezier(.7,0,.84,0)}
  32%{transform:scale(.94);opacity:0}100%{transform:scale(.94);opacity:0}}
.c8-lockup{position:relative;width:var(--mark);height:var(--mark);animation:c8-lift var(--t-liftDur) var(--e-out) var(--t-lift) both}
@keyframes c8-lift{to{transform:translateY(calc(-1 * var(--lift)))}}

/* Mark */
.c8-svg{display:block;width:100%;height:100%;overflow:visible}
.c8-svg *{transform-box:view-box}
.c8-bump{transform-origin:100px 95px;animation:c8-bump 520ms var(--e-out) var(--t-lock) both}
@keyframes c8-bump{0%{transform:scale(1)}30%{transform:scale(1.05)}100%{transform:scale(1)}}

.c8-line{fill:none;stroke:currentColor;stroke-opacity:.4;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.c8-strong{stroke-opacity:.95}
.c8-wall{fill:none;stroke:currentColor;stroke-opacity:.32;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.c8-label{font:500 7px/1 ui-monospace,'JetBrains Mono',SFMono-Regular,Menlo,monospace;fill:currentColor;fill-opacity:.5}
.c8-caption{font:600 7px/1 ui-monospace,'JetBrains Mono',SFMono-Regular,Menlo,monospace;letter-spacing:.32em;text-transform:uppercase;fill:currentColor;fill-opacity:.5}
.c8-svg .c8-ripple{fill:none;stroke:currentColor;stroke-width:1.2;opacity:0;transform-box:fill-box;transform-origin:center;
  animation:c8-ripple 700ms var(--e-out) var(--d) forwards}
@keyframes c8-ripple{from{opacity:.6;transform:scale(1)}to{opacity:0;transform:scale(3)}}

/* Scene */
.c8-fill{fill:currentColor}
.c8-dim{fill-opacity:${DIM}}
.c8-cut{fill:var(--ink)}
.c8-stand{fill:none;stroke:currentColor;stroke-opacity:${DIM};stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.c8-cable{fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round}
.c8-arm-cut{fill:none;stroke:var(--ink);stroke-width:15;stroke-linecap:round;stroke-linejoin:round}
.c8-arm{fill:none;stroke:currentColor;stroke-width:9.5;stroke-linecap:round;stroke-linejoin:round}
.c8-glyph{font:700 11px/1 ui-monospace,'JetBrains Mono',SFMono-Regular,Menlo,monospace;fill:currentColor}
.c8-badge{fill:var(--ink);stroke:currentColor;stroke-width:1.6}
.c8-check{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}

/* Wordmark */
.c8-below{position:absolute;left:50%;top:calc(100% - clamp(4px,2vmin,14px));transform:translateX(-50%);
  display:flex;flex-direction:column;align-items:center;gap:clamp(10px,1.8vmin,14px);white-space:nowrap;pointer-events:none}
.c8-word{display:flex;align-items:baseline;font-family:'Space Grotesk','Segoe UI',system-ui,sans-serif;font-weight:700;
  font-size:clamp(36px,8vmin,68px);line-height:1;letter-spacing:-.035em}
.c8-cw{display:inline-block;overflow:hidden;padding:.08em .015em .16em;margin:-.08em -.015em -.16em}
.c8-ch{display:inline-block;animation:c8-rise var(--t-letterDur) var(--e-out) var(--d) both}
@keyframes c8-rise{from{transform:translateY(110%) rotate(6deg);opacity:0;filter:blur(8px)}to{transform:none;opacity:1;filter:blur(0)}}
.c8-ate{display:inline-flex;overflow:hidden;max-width:1.6em;animation:c8-collapse var(--t-morphDur) var(--e-io) var(--t-morph) forwards}
@keyframes c8-collapse{to{max-width:0;opacity:0;filter:blur(6px)}}
.c8-eight{display:inline-block;max-width:0;opacity:0;padding-right:.04em;transform-origin:.3em 55%;
  animation:c8-eight var(--t-eightDur) var(--e-out) var(--t-eight) forwards,c8-glint 900ms ease-out calc(var(--t-eight) + 260ms) both}
@keyframes c8-eight{0%{max-width:0;opacity:0;transform:rotate(-90deg) scale(.55)}35%{opacity:1}100%{max-width:.9em;opacity:1;transform:none}}
@keyframes c8-glint{0%,100%{text-shadow:0 0 0 rgba(255,255,255,0)}35%{text-shadow:0 0 18px rgba(255,255,255,.75)}}
.c8-tag{font:600 clamp(10px,1.5vmin,12px)/1 'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;text-transform:uppercase;
  letter-spacing:.3em;padding-left:.3em;color:currentColor;opacity:0;animation:c8-tag var(--t-tagDur) var(--e-out) var(--t-tag) forwards}
@keyframes c8-tag{from{opacity:0;letter-spacing:.7em;padding-left:.7em}to{opacity:.55;letter-spacing:.3em;padding-left:.3em}}

/* Chrome */
.c8-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;

export default IntroSplash;