import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';

/* ───────────── Logo geometry (inlined, 64-unit grid) ─────────────
   The Calibr8 mark: two stacked diamonds crossing at the waist, with the accent
   node on the crossing. If you also keep brand/Mark.jsx, import MARK from there
   instead of this block so there is a single source of truth. */
const MARK = {
  box: 64,
  stroke: 6,
  top: 'M32 7L44 19L32 31L20 19Z',
  bottom: 'M32 27L47 42L32 57L17 42Z',
  topV: [[32, 7], [44, 19], [32, 31], [20, 19]],
  bottomV: [[32, 27], [47, 42], [32, 57], [17, 42]],
  node: { cx: 32, cy: 29, side: 7.6, rx: 0.6, rot: 45 },
  crop: { x: 12, y: 2, w: 40, h: 60 },
};

/**
 * Calibr8 brand intro — monochrome, code-flavoured.
 * "Every structure you practise, every error you fix, compiles into you."
 *
 * Seven nodes are the whole cast. They never disappear; they re-form into each structure:
 *
 *   0.08s  TREE         Binary tree builds level-by-level (BFS order), nodes pop with ripples.
 *   0.62s  ARRAY        Nodes square off into an array in BFS order (the tree's heap layout),
 *                       indices appear, a pointer scans the cells.
 *   1.18s  LINKED LIST  "head" appears, nodes round off and spread while next-pointers draw.
 *   1.62s  STACK        Quick pushes: each node rises as a plate and drops into the stack.
 *   2.12s  QUEUE        Stack tips into a tube; front dequeues and re-enqueues at the rear.
 *   2.94s  EDITOR       An editor window draws (solve.cpp); the seven nodes become its seven
 *                       lines of code, line numbers tick in, a caret blinks.
 *   3.52s  RUN          `$ run --tests` …
 *   3.66s  ERROR        Window shakes, line 4 gets an error squiggle and an inverted "✗ WA" tag,
 *                       terminal: "✗ wrong answer · test 7/12".
 *   3.90s  FIX          Line 4 is deleted and retyped.
 *   4.12s  ACCEPTED     "✓ accepted · 12ms", a highlight sweeps down the code.
 *   4.32s  COMPILE      The editor dissolves; six lines fly to the corners of the Calibr8 mark's
 *                       two diamonds, the diamonds draw through them, and the line you fixed
 *                       lands on the crossing as the lime node: the one accent in the intro.
 *   5.20s  WORDMARK     "Calibrate" is typed with a caret, "ate" is backspaced, "8" typed.
 *   6.33s  RENDER       Glitch + flash, the black tears away in strips (like lines being
 *                       re-rendered) while the logo glides into the header logo
 *                       ([data-intro-mark] / [data-intro-word] inside [data-intro-logo]).
 *   ~7.3s  DONE         Overlay removed in the same frame the last exit animation finishes.
 *
 * For the landing page itself: wrap content in <IntroReveal> (staggered rise-in as the strips
 * tear away) and use <DecodeText> for headlines (code glyphs scramble into the real text).
 *
 *   - Ink #0A0A0A and warm white, plus the brand accent on the node only (--c8-accent).
 *   - Shown once per tab session by default (`oncePerSession`); never under reduced motion.
 *   - "Press any key to skip" / "Tap anywhere to skip"; any key or tap skips.
 *   - `useIntroPhase()` → 'intro' | 'revealing' | 'done'.
 */

/* ───────────────────── Timeline (ms) — single source of truth ───────────────────── */
const T = {
  node: [80, 170, 200, 280, 305, 330, 355], // tree nodes, BFS order
  array: 620,
  arrDur: 360,
  arrStagger: 25,
  scan: 940,
  scanStep: 28,
  list: 1180,
  listDur: 380,
  listStagger: 25,
  stack: 1620,
  pushStagger: 45,
  pushRise: 150,
  pushDrop: 230,
  queue: 2120,
  queueDur: 340,
  queueStagger: 25,
  shift: 2560,
  shiftDur: 300,
  editor: 2940,
  edStagger: 30,
  edDur: 400,
  run: 3520,
  error: 3660,
  fix: 3900,
  accept: 4120,
  collapse: 4320,
  colStagger: 30,
  colDur: 460,
  markDraw: 4860,
  markDur: 480,
  lock: 5360,
  lift: 5380,
  liftDur: 600,
  type: 5200,
  typeStep: 46,
  del: 5700,
  delStep: 55,
  eight: 5900,
  tag: 5940,
  tagDur: 500,
  exit: 6330,
};
// Exit choreography (ms, relative to T.exit)
// Exit choreography (ms, relative to T.exit)
const X = { glitch: 220, flashAt: 110, flashDur: 220, stripsAt: 200, stripStagger: 30, stripDur: 560, glideAt: 260, glideDur: 660, fadeDur: 200 };
const STRIPS = 12;
const SKIP_MS = 340;
const HINT_AT = 1000;

export const INTRO_DURATION_MS =
  T.exit + Math.max(X.stripsAt + (STRIPS / 2) * X.stripStagger + X.stripDur, X.glideAt + X.glideDur);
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
const EASE_IO = 'cubic-bezier(.65,0,.35,1)';
const EASE_TEAR = 'cubic-bezier(.76,0,.24,1)';
const seg = (at, dur, ease, to) => ({ at, dur, ease: E[ease] ?? E.lin, to });

/* ─────────────────────────────── Layouts (viewBox 0 0 200 200) ─────────────────────────────── */
const N = 7;
const TREE_POS = [[100, 50], [60, 95], [140, 95], [40, 140], [80, 140], [120, 140], [160, 140]];
const EDGES = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
const ARRAY_X = (i) => 100 + (i - 3) * 24;
const LIST_X = (i) => 100 + (i - 3) * 28;
const STACK_Y = (i) => 142 - i * 14;
const QUEUE_X = (i) => 100 + (i - 3) * 18;
const SHADE = (i) => 0.38 + (0.62 * i) / 6;
const CAPTION_Y = 168;
const ZOOM = 1.4; // structures play larger; the editor settles back to 1

/* Editor */
const WIN_D = 'M38 40H162Q170 40 170 48V142Q170 150 162 150H38Q30 150 30 142V48Q30 40 38 40Z';
const LINE_Y = (j) => 64 + j * 9;
const LINES = [
  { x0: 48, w: 60, a: 1 }, //    int solve(vector<int>& a) {
  { x0: 56, w: 44, a: 0.55 }, //   int lo = 0, hi = n - 1;
  { x0: 56, w: 70, a: 0.85 }, //   while (lo <= hi) {
  { x0: 64, w: 52, a: 1 }, //        mid = (lo + hi) / 2;   ← the bug
  { x0: 64, w: 30, a: 0.55 }, //     ...
  { x0: 56, w: 36, a: 0.85 }, //   }
  { x0: 48, w: 8, a: 1 }, //     }
];
const BUG = 3;
const BUG_FIXED_W = 40;
// After the queue shift the nodes sit left→right as 1,2,3,4,5,6,0 → they become lines top→bottom.
const TOKEN_LINE = [6, 0, 1, 2, 3, 4, 5];

/* Logo — the Calibr8 mark (src/brand/Mark.jsx), drawn at MK scale inside the 200-unit canvas.
   Six code lines become beads on the 8's two loops; the loops draw through them. The line you just
   fixed (the bug) becomes the node: the one accent in the whole intro. */
const MK = 1.5;
const MK_CX = 100;
const MK_CY = 92;
const mk = (x, y) => [MK_CX + (x - 32) * MK, MK_CY + (y - 32) * MK];
const MK_T = `translate(${MK_CX} ${MK_CY}) scale(${MK}) translate(-32 -32)`;
const MK_SW = MARK.stroke * MK;
// where each code line lands: a corner of the two diamonds. Line BUG becomes the node on the crossing.
const BEADS = {
  0: mk(...MARK.topV[0]),
  1: mk(...MARK.topV[3]),
  2: mk(...MARK.topV[1]),
  4: mk(...MARK.bottomV[3]),
  5: mk(...MARK.bottomV[1]),
  6: mk(...MARK.bottomV[2]),
};
const NODE_AT = mk(MARK.node.cx, MARK.node.cy);
// the part of the 200-unit canvas that the header's <Calibr8Mark crop> shows, for the glide
const LOGO_BOX = { x: mk(MARK.crop.x, 0)[0], y: mk(0, MARK.crop.y)[1], w: MARK.crop.w * MK, h: MARK.crop.h * MK };
const LOGO_LAND = T.markDraw + 100 + T.markDur;

/* ─────────────────────────────── Token (node) timelines ─────────────────────────────── */
const TOKEN_INIT = TREE_POS.map(([x, y]) => ({ x, y, w: 12, h: 12, rx: 6, s: 0, o: 1, a: 1, rot: 0, ac: 0 }));
const TOKEN_SEGS = TREE_POS.map((_, i) => {
  const base = SHADE(i);
  const s = [
    seg(T.node[i], 420, 'back', { s: 1 }),
    seg(T.array + i * T.arrStagger, T.arrDur, 'io', { x: ARRAY_X(i), y: 100, w: 22, h: 22, rx: 3.5, a: base }),
    seg(T.scan + i * T.scanStep, 110, 'out', { a: 1 }),
    seg(T.scan + i * T.scanStep + 110, 240, 'out', { a: base }),
    seg(T.list + i * T.listStagger, T.listDur, 'io', { x: LIST_X(i), w: 13, h: 13, rx: 6.5 }),
    seg(T.stack + i * T.pushStagger, T.pushRise, 'io', { x: 100, y: 28, w: 46, h: 11, rx: 2.5 }),
    seg(T.stack + i * T.pushStagger + T.pushRise, T.pushDrop, 'back', { y: STACK_Y(i) }),
    seg(T.queue + i * T.queueStagger, T.queueDur, 'io', { x: QUEUE_X(i), y: 100, w: 14, h: 22, rx: 3 }),
  ];
  if (i === 0) {
    s.push(seg(T.shift, 170, 'in', { x: 22, o: 0 }));
    s.push(seg(T.shift + 170, 0, 'lin', { x: 182 }));
    s.push(seg(T.shift + 180, 240, 'out', { x: QUEUE_X(6), o: 1 }));
  } else {
    s.push(seg(T.shift + (i - 1) * 12, T.shiftDur, 'io', { x: QUEUE_X(i - 1) }));
  }
  // editor: become line j of the code
  const j = TOKEN_LINE[i];
  const L = LINES[j];
  const cx = L.x0 + L.w / 2;
  s.push(seg(T.editor + j * T.edStagger, T.edDur, 'io', { x: cx, y: LINE_Y(j), w: L.w, h: 4, rx: 2, a: L.a }));
  if (j === BUG) {
    // error: the bad line twitches; fix: deleted back to the indent, retyped shorter
    s.push(seg(T.error, 40, 'lin', { x: cx + 2.5 }));
    s.push(seg(T.error + 40, 50, 'lin', { x: cx - 2.5 }));
    s.push(seg(T.error + 90, 50, 'lin', { x: cx + 1.5 }));
    s.push(seg(T.error + 140, 60, 'out', { x: cx }));
    s.push(seg(T.fix, 160, 'in', { w: 0, x: L.x0 }));
    s.push(seg(T.fix + 190, 240, 'out', { w: BUG_FIXED_W, x: L.x0 + BUG_FIXED_W / 2 }));
  }
  // accepted: a highlight sweeps down the code
  s.push(seg(T.accept + j * 30, 90, 'out', { a: 1 }));
  s.push(seg(T.accept + j * 30 + 90, 200, 'out', { a: L.a }));
  // compile: fold into the mark
  const at = T.collapse + j * T.colStagger;
  if (j === BUG) {
    const side = MARK.node.side * MK;
    s.push(seg(at, T.colDur, 'io', { x: NODE_AT[0], y: NODE_AT[1], w: side, h: side, rx: MARK.node.rx * MK, rot: MARK.node.rot, a: 1 }));
    s.push(seg(at + T.colDur - 120, 260, 'out', { ac: 1 }));
  } else {
    const [bx, by] = BEADS[j];
    const bead = MK_SW * 1.15;
    s.push(seg(at, T.colDur, 'io', { x: bx, y: by, w: bead, h: bead, rx: 0.8, rot: 45, a: 1 }));
    s.push(seg(T.markDraw + 100 + T.markDur - 60, 200, 'out', { o: 0 }));
  }
  return s.sort((m, n) => m.at - n.at);
});
const ZOOM_SEGS = [seg(T.editor - 120, 620, 'io', { z: 1.18 }), seg(T.collapse, 600, 'io', { z: 1 })];
const SHAKE_SEGS = [
  seg(T.error, 30, 'lin', { sx: 3.2 }),
  seg(T.error + 30, 40, 'lin', { sx: -3 }),
  seg(T.error + 70, 40, 'lin', { sx: 2 }),
  seg(T.error + 110, 40, 'lin', { sx: -1.2 }),
  seg(T.error + 150, 60, 'out', { sx: 0 }),
];

/* ─────────────────────────────── Supporting graphics ─────────────────────────────── */
const fadeIn = (at, dur = 220) => seg(at, dur, 'out', { o: 1 });
const fadeOut = (at, dur = 180) => seg(at, dur, 'out', { o: 0 });
const show = (at, o = 1) => seg(at, 0, 'lin', { o });
// Lines start fully hidden (no round-cap dots) and become visible the instant they start drawing.
const drawIn = (at, dur, ease = 'out') => [show(at), seg(at, dur, ease, { d: 1 })];
const arrowL = (x, y) => `M${x - 2} ${y - 3.5}L${x - 6} ${y}L${x - 2} ${y + 3.5}`;
const HIDDEN_LINE = { d: 0, o: 0 };
const squiggle = (x0, x1, y) => {
  let d = `M${x0} ${y}`;
  for (let x = x0, up = true; x < x1; x += 2, up = !up) d += `Q${x + 1} ${y + (up ? -1.6 : 1.6)} ${x + 2} ${y}`;
  return d;
};

const CAPTIONS = [
  ['tree', 120, T.array - 30],
  ['array', T.array + 200, T.list - 30],
  ['linked list', T.list, T.stack - 30],
  ['stack', T.stack + 120, T.queue - 30],
  ['queue', T.queue + 180, T.editor - 40],
];
const ED_OUT = (extra = 0) => fadeOut(T.collapse + extra, 200);

const DECOS = [
  /* ── structures ── */
  ...EDGES.map(([p, c]) => ({
    tag: 'path', cls: 'c8-line',
    d: `M${TREE_POS[p][0]} ${TREE_POS[p][1]}L${TREE_POS[c][0]} ${TREE_POS[c][1]}`,
    init: HIDDEN_LINE, segs: [...drawIn(T.node[c] + 30, 260), fadeOut(T.array - 30, 200)],
  })),
  ...Array.from({ length: N }, (_, i) => ({
    tag: 'text', cls: 'c8-label', x: ARRAY_X(i), y: 126, text: String(i),
    init: { o: 0 }, segs: [fadeIn(T.array + 220 + i * 25), fadeOut(T.list - 40)],
  })),
  {
    tag: 'path', cls: 'c8-line c8-strong', d: 'M0 -6L0 0M-3 -3L0 0L3 -3', move: true,
    init: { o: 0, x: ARRAY_X(0), y: 82 },
    segs: [fadeIn(T.scan - 60, 100), seg(T.scan, 6 * T.scanStep + 100, 'io', { x: ARRAY_X(6) }), fadeOut(T.scan + 6 * T.scanStep + 120, 140)],
  },
  {
    tag: 'text', cls: 'c8-label', x: LIST_X(0), y: 85, text: 'head',
    init: { o: 0 }, segs: [fadeIn(T.list, 200), fadeOut(T.stack - 20)],
  },
  ...Array.from({ length: N - 1 }, (_, k) => {
    const a = LIST_X(k) + 8.5, b = LIST_X(k + 1) - 8.5;
    return {
      tag: 'path', cls: 'c8-line c8-strong', d: `M${a} 100H${b}M${b - 3.5} 96.5L${b} 100L${b - 3.5} 103.5`,
      init: HIDDEN_LINE, segs: [...drawIn(T.list + 160 + k * 25, 220), fadeOut(T.stack - 20, 160)],
    };
  }),
  {
    tag: 'path', cls: 'c8-wall', d: 'M71 40V150Q71 154 75 154H125Q129 154 129 150V40',
    init: HIDDEN_LINE, segs: [...drawIn(T.stack, 380, 'io'), fadeOut(T.queue, 200)],
  },
  ...[86, 114].map((y) => ({
    tag: 'path', cls: 'c8-wall', d: `M30 ${y}H170`,
    init: HIDDEN_LINE, segs: [...drawIn(T.queue + 80, 360, 'io'), fadeOut(T.editor + 40, 200)],
  })),
  ...[[26, 10], [190, 176]].map(([a, b]) => ({
    tag: 'path', cls: 'c8-line c8-strong', d: `M${a} 100H${b}${arrowL(b, 100)}`,
    init: HIDDEN_LINE, segs: [...drawIn(T.queue + 300, 220), fadeOut(T.editor, 180)],
  })),
  ...[['front', QUEUE_X(0)], ['rear', QUEUE_X(6)]].map(([text, x]) => ({
    tag: 'text', cls: 'c8-label', x, y: 128, text,
    init: { o: 0 }, segs: [fadeIn(T.queue + 280), fadeOut(T.editor - 40)],
  })),
  ...CAPTIONS.map(([text, inAt, outAt]) => ({
    tag: 'text', cls: 'c8-caption', x: 100, y: CAPTION_Y, text,
    init: { o: 0 }, segs: [fadeIn(inAt, 200), fadeOut(outAt, 160)],
  })),

  /* ── editor ── */
  { tag: 'path', cls: 'c8-window', d: WIN_D, init: HIDDEN_LINE, segs: [...drawIn(T.editor - 60, 440, 'io'), ED_OUT()] },
  ...[54, 128].map((y, k) => ({
    tag: 'path', cls: 'c8-rule', d: `M30 ${y}H170`, init: HIDDEN_LINE, segs: [...drawIn(T.editor + 100 + k * 80, 300, 'io'), ED_OUT()],
  })),
  ...[39, 45.5, 52].map((cx, k) => ({
    tag: 'circle', cls: 'c8-fill c8-dim', cx, cy: 47, r: 2, init: { o: 0 }, segs: [fadeIn(T.editor + 180 + k * 40, 160), ED_OUT()],
  })),
  {
    tag: 'text', cls: 'c8-mono c8-tab', x: 100, y: 49.2, text: 'solve.cpp',
    init: { o: 0 }, segs: [fadeIn(T.editor + 260), ED_OUT()],
  },
  ...LINES.map((_, j) => ({
    tag: 'text', cls: 'c8-mono c8-gutter', x: 42, y: LINE_Y(j) + 1.9, anchor: 'end', text: String(j + 1),
    init: { o: 0 }, segs: [fadeIn(T.editor + j * T.edStagger + 220, 160), ED_OUT()],
  })),
  {
    tag: 'rect', cls: 'c8-fill', x: 58.5, y: LINE_Y(6) - 3, w: 1.4, h: 6, rx: 0.4,
    init: { o: 0 },
    segs: [show(T.editor + 6 * T.edStagger + T.edDur - 40), show(T.run - 120, 0), show(T.run - 60), show(T.run, 0)],
  },
  // terminal
  {
    tag: 'text', cls: 'c8-mono c8-term', x: 38, y: 141, anchor: 'start', text: '$ run --tests',
    init: { o: 0 }, segs: [fadeIn(T.run, 100), show(T.error - 10, 0), fadeIn(T.fix + 140, 100), show(T.accept - 10, 0)],
  },
  {
    tag: 'text', cls: 'c8-mono c8-term c8-strongtext', x: 38, y: 141, anchor: 'start', text: '✗ wrong answer · test 7/12',
    init: { o: 0 }, segs: [show(T.error), show(T.fix + 130, 0)],
  },
  {
    tag: 'text', cls: 'c8-mono c8-term c8-strongtext', x: 38, y: 141, anchor: 'start', text: '✓ accepted · 12ms',
    init: { o: 0 }, segs: [show(T.accept), ED_OUT()],
  },
  // error marks on the bad line
  {
    tag: 'path', cls: 'c8-squiggle', d: squiggle(LINES[BUG].x0, LINES[BUG].x0 + LINES[BUG].w, LINE_Y(BUG) + 4.6), layer: 'front',
    init: HIDDEN_LINE, segs: [...drawIn(T.error + 40, 200), fadeOut(T.fix, 120)],
  },
  {
    tag: 'rect', cls: 'c8-fill', x: 122, y: LINE_Y(BUG) - 4, w: 30, h: 8, rx: 2, layer: 'front',
    init: { o: 0 }, segs: [show(T.error + 20), fadeOut(T.fix, 120)],
  },
  {
    tag: 'text', cls: 'c8-mono c8-badge', x: 137, y: LINE_Y(BUG) + 1.9, text: '✗ WA', layer: 'front',
    init: { o: 0 }, segs: [show(T.error + 20), fadeOut(T.fix, 120)],
  },
  // the mark's two diamonds draw through the beads
  { tag: 'path', cls: 'c8-markline', d: MARK.top, transform: MK_T, init: HIDDEN_LINE, segs: drawIn(T.markDraw, T.markDur, 'io') },
  { tag: 'path', cls: 'c8-markline', d: MARK.bottom, transform: MK_T, init: HIDDEN_LINE, segs: drawIn(T.markDraw + 100, T.markDur, 'io') },
].map((dc) => ({ ...dc, segs: dc.segs.sort((a, b) => a.at - b.at) }));
const CLOCK_END = LOGO_LAND + 200;

/* ─────────────────────── Phase store (for the landing page) ─────────────────────── */
let phase = 'intro';
let splashPresent = false;
const listeners = new Set();
function setPhase(next) {
  if (phase === next) return;
  phase = next;
  listeners.forEach((fn) => fn(next));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(next === 'done' ? INTRO_DONE_EVENT : INTRO_REVEAL_EVENT));
  }
}

/** 'intro' while the splash covers the page, 'revealing' during the exit, 'done' after. */
export function useIntroPhase() {
  const [value, setValue] = useState(phase);
  useEffect(() => {
    setValue(phase);
    listeners.add(setValue);
    return () => listeners.delete(setValue);
  }, []);
  return value;
}

/** True once the intro has finished, or straight away when this page has no intro. */
export function useIntroDone() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const check = () => setDone(phase === 'done' || !splashPresent);
    check();
    listeners.add(check);
    return () => listeners.delete(check);
  }, []);
  return done;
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
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ─────────────────────────────── Landing-page helpers ─────────────────────────────── */
const REVEAL_CSS =
  `.c8r>*{opacity:0;transform:translateY(28px);filter:blur(8px);
  transition:opacity .7s ease,transform .9s cubic-bezier(.2,.8,.2,1),filter .7s ease}
.c8r[data-on="1"]>*{opacity:1;transform:none;filter:none}
@media (prefers-reduced-motion:reduce){.c8r>*{transform:none;filter:none}}` +
  Array.from({ length: 16 }, (_, i) => `.c8r>*:nth-child(${i + 1}){transition-delay:calc(var(--c8r-delay) + ${i} * var(--c8r-stagger))}`).join('');

/**
 * Wrap landing content (not the header logo) in this: its direct children rise in, one after
 * another, as the intro tears away. Works without the intro too (animates in on mount).
 */
export function IntroReveal({ as: Tag = 'div', children, className = '', stagger = 80, delay = 240, style, ...rest }) {
  const ph = useIntroPhase();
  const ready = ph !== 'intro' || !splashPresent;
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!ready) return undefined;
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, [ready]);
  return (
    <>
      <style>{REVEAL_CSS}</style>
      <Tag
        {...rest}
        className={`c8r ${className}`}
        data-on={on ? '1' : '0'}
        style={{ '--c8r-stagger': `${stagger}ms`, '--c8r-delay': `${delay}ms`, ...style }}
      >
        {children}
      </Tag>
    </>
  );
}

const GLYPHS = '<>/{}[]();=+*#_01';
/** Text that scrambles through code glyphs into the real string when the intro reveals. */
export function DecodeText({ as: Tag = 'span', text, duration = 900, delay = 180, className, style }) {
  const ph = useIntroPhase();
  const ready = ph !== 'intro' || !splashPresent; // flips once; 'revealing' → 'done' must not restart it
  const [out, setOut] = useState(text);
  useEffect(() => {
    if (!ready || reducedMotion()) {
      setOut(text);
      return undefined;
    }
    const chars = [...text];
    const n = chars.length;
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (now) => {
      const t = now - t0;
      let done = true;
      const s = chars
        .map((c, i) => {
          const settle = (i / n) * duration * 0.7 + duration * 0.3;
          if (c === ' ' || t >= settle) return c;
          done = false;
          return GLYPHS[(Math.random() * GLYPHS.length) | 0];
        })
        .join('');
      setOut(s);
      if (!done) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      setOut(text);
    };
  }, [ready, text, duration, delay]);
  return (
    <Tag className={className} style={style} aria-label={text}>
      <span aria-hidden="true">{out}</span>
    </Tag>
  );
}

/* ─────────────────────────────── Intro ─────────────────────────────── */
const ms = (n) => `${Math.round(n)}ms`;
const ROOT_VARS = Object.fromEntries(
  Object.entries(T)
    .filter(([, v]) => typeof v === 'number')
    .map(([k, v]) => [`--t-${k}`, ms(v)]),
);
const parseRGB = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);

function findHeaderTargets() {
  const host = document.querySelector('[data-intro-logo]');
  if (!host) return null;
  const mark = host.querySelector('[data-intro-mark]');
  const word = host.querySelector('[data-intro-word]');
  return mark || word ? { host, mark, word } : null;
}

export function IntroSplash({ onDone, oncePerSession = true }) {
  const [visible, setVisible] = useState(() => {
    const v = shouldShow(oncePerSession);
    if (v) splashPresent = true;
    return v;
  });
  const [skipping, setSkipping] = useState(false);
  const doneRef = useRef(false);
  const exitingRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const rootRef = useRef(null);
  const zoomRef = useRef(null);
  const tokRefs = useRef([]);
  const rectRefs = useRef([]);
  const decoRefs = useRef([]);
  const svgRef = useRef(null);
  const wordRef = useRef(null);
  const caretRef = useRef(null);
  const tagRef = useRef(null);
  const hintRef = useRef(null);
  const throughRef = useRef(null);
  const stripRefs = useRef([]);
  const flashRef = useRef(null);
  const targetsRef = useRef(null);
  const [hint] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 'Tap anywhere to skip' : 'Press any key to skip',
  );

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    // Commit the unmount synchronously, in the same frame the exit ended, and reveal the real logo.
    flushSync(() => setVisible(false));
    const tg = targetsRef.current;
    if (tg) {
      if (tg.mark) tg.mark.style.visibility = '';
      if (tg.word) tg.word.style.visibility = '';
    }
    setPhase('done');
    onDoneRef.current?.();
  }, []);

  const skip = useCallback(() => {
    if (!doneRef.current) setSkipping(true);
  }, []);

  /** Glitch → flash → strips tear away, while the logo glides into the header logo. */
  const runExit = useCallback(() => {
    if (exitingRef.current || doneRef.current) return;
    exitingRef.current = true;
    setPhase('revealing');
    const root = rootRef.current, word = wordRef.current, svg = svgRef.current;
    const strips = stripRefs.current.filter(Boolean);
    if (!root || !word || !svg || !strips.length || !root.animate) {
      finish();
      return;
    }
    root.classList.add('c8-exiting');
    const opt = (delay, duration, easing = EASE_IO) => ({ delay, duration, easing, fill: 'forwards' });
    const anims = [];

    // 1. glitch the lock-up (a couple of torn, offset frames) and a soft flash
    throughRef.current?.animate(
      [
        { transform: 'none', clipPath: 'inset(0 0 0 0)' },
        { transform: 'translateX(-7px)', clipPath: 'inset(12% 0 58% 0)', offset: 0.2 },
        { transform: 'translateX(6px) skewX(-8deg)', clipPath: 'inset(52% 0 18% 0)', offset: 0.45 },
        { transform: 'translateX(-3px)', clipPath: 'inset(0 0 0 0)', offset: 0.7 },
        { transform: 'none', clipPath: 'inset(0 0 0 0)' },
      ],
      { duration: X.glitch, easing: 'steps(5, end)' },
    );
    flashRef.current?.animate([{ opacity: 0 }, { opacity: 0.38, offset: 0.25 }, { opacity: 0 }], opt(X.flashAt, X.flashDur, 'ease-out'));

    // 2. the black tears away in strips, from the middle outwards, alternating directions
    strips.forEach((el, i) => {
      const order = Math.abs(i - (STRIPS - 1) / 2);
      const dir = i % 2 ? 1 : -1;
      anims.push(
        el.animate([{ transform: 'none' }, { transform: `translateX(${dir * 101}%)` }], opt(X.stripsAt + order * X.stripStagger, X.stripDur, EASE_TEAR)),
      );
    });

    // 3. fade what isn't part of the header logo
    [tagRef.current, hintRef.current, caretRef.current].forEach((el) =>
      el?.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], opt(0, X.fadeDur)),
    );

    // 4. glide the mark and the wordmark into the header logo (or dip out if there is none)
    const tg = targetsRef.current || findHeaderTargets();
    const glide = (el, from, to, sc, lag = 0) => {
      el.style.transformOrigin = '0 0';
      return el.animate(
        [{ transform: 'none' }, { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${sc})` }],
        opt(X.glideAt + lag, X.glideDur - lag),
      );
    };
    let glided = false;
    if (tg?.mark) {
      const br = svg.getBoundingClientRect();
      const u = br.width / 200;
      const mr = tg.mark.getBoundingClientRect();
      const sc = mr.height / (LOGO_BOX.h * u);
      anims.push(glide(svg, { left: br.left + LOGO_BOX.x * u * sc, top: br.top + LOGO_BOX.y * u * sc }, mr, sc));
      glided = true;
    }
    if (tg?.word) {
      const wr = word.getBoundingClientRect();
      const tr = tg.word.getBoundingClientRect();
      const sc = parseFloat(getComputedStyle(tg.word).fontSize) / parseFloat(getComputedStyle(word).fontSize);
      anims.push(glide(word, { left: wr.left, top: wr.top + (wr.height * sc) / 2 }, { left: tr.left, top: tr.top + tr.height / 2 }, sc, 90));
      glided = true;
    }
    if (!glided && throughRef.current) {
      anims.push(
        throughRef.current.animate(
          [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.06)' }],
          opt(X.stripsAt, 360, 'cubic-bezier(.7,0,.84,0)'),
        ),
      );
    }
    Promise.all(anims.map((a) => a.finished)).then(finish, finish);
  }, [finish]);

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
    const safety = setTimeout(finish, INTRO_DURATION_MS + 800);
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

  // One clock: structures, editor and logo via direct attribute writes, then the exit.
  useLayoutEffect(() => {
    if (!visible || !rootRef.current) return undefined;
    const tg = findHeaderTargets();
    targetsRef.current = tg;
    if (tg?.mark) tg.mark.style.visibility = 'hidden';
    if (tg?.word) tg.word.style.visibility = 'hidden';

    const fg = parseRGB(getComputedStyle(rootRef.current).color);
    const FGc = fg.length === 3 ? fg : [245, 245, 242];
    const accRaw = (getComputedStyle(document.documentElement).getPropertyValue('--c8-accent') || '').trim();
    const ACc = /^#[0-9a-f]{6}$/i.test(accRaw) ? [1, 3, 5].map((k) => parseInt(accRaw.slice(k, k + 2), 16)) : [198, 255, 61];
    const mixc = (t) => `rgb(${FGc.map((v, k) => Math.round(v + (ACc[k] - v) * t)).join(',')})`;
    const FG = mixc(0);
    const f = (n) => n.toFixed(2);
    let staticDone = false;

    const render = (t) => {
      const z = resolve({ z: ZOOM }, ZOOM_SEGS, t).z;
      const sx = resolve({ sx: 0 }, SHAKE_SEGS, t).sx;
      zoomRef.current?.setAttribute('transform', `translate(${f(100 + sx)} 100) scale(${z.toFixed(4)}) translate(-100 -100)`);
      for (let i = 0; i < N; i++) {
        const g = tokRefs.current[i];
        const r = rectRefs.current[i];
        if (!g || !r) continue;
        const s = resolve(TOKEN_INIT[i], TOKEN_SEGS[i], t);
        g.setAttribute('transform', `translate(${f(s.x)} ${f(s.y)}) rotate(${f(s.rot)}) scale(${s.s.toFixed(3)})`);
        g.setAttribute('opacity', s.o.toFixed(3));
        r.setAttribute('x', f(-s.w / 2));
        r.setAttribute('y', f(-s.h / 2));
        r.setAttribute('width', f(Math.max(0, s.w)));
        r.setAttribute('height', f(s.h));
        r.setAttribute('rx', f(Math.max(0, Math.min(s.rx, s.w / 2, s.h / 2))));
        r.setAttribute('fill', s.ac > 0 ? mixc(s.ac) : FG);
        r.setAttribute('fill-opacity', s.a.toFixed(3));
      }
      for (let k = 0; k < DECOS.length; k++) {
        const el = decoRefs.current[k];
        if (!el) continue;
        const dc = DECOS[k];
        const s = resolve(dc.init, dc.segs, t);
        el.setAttribute('opacity', s.o.toFixed(3));
        if (s.d !== undefined) {
          el.setAttribute('stroke-dashoffset', (1 - s.d).toFixed(4));
          el.setAttribute('stroke-dasharray', s.d >= 0.999 ? 'none' : '1');
        }
        if (dc.move) el.setAttribute('transform', `translate(${f(s.x)} ${f(s.y)})`);
      }
    };

    const t0 = performance.now();
    let raf = 0;
    const frame = (now) => {
      const t = now - t0;
      if (!staticDone) {
        render(t);
        if (t >= CLOCK_END) staticDone = true;
      }
      if (t >= T.exit) {
        runExit();
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    render(0);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      if (tg?.mark) tg.mark.style.visibility = '';
      if (tg?.word) tg.word.style.visibility = '';
    };
  }, [visible, runExit]);

  if (!visible || typeof document === 'undefined') return null;

  const renderDeco = (dc, k) => {
    const common = {
      ref: (el) => {
        decoRefs.current[k] = el;
      },
      className: dc.cls,
      opacity: dc.init.o,
    };
    const moveT = dc.move ? `translate(${dc.init.x} ${dc.init.y})` : undefined;
    switch (dc.tag) {
      case 'text':
        return (
          <text key={k} {...common} x={dc.x} y={dc.y} textAnchor={dc.anchor || 'middle'}>
            {dc.text}
          </text>
        );
      case 'circle':
        return <circle key={k} {...common} cx={dc.cx} cy={dc.cy} r={dc.r} />;
      case 'rect':
        return <rect key={k} {...common} x={dc.x} y={dc.y} width={dc.w} height={dc.h} rx={dc.rx} />;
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
            transform={moveT || dc.transform}
          />
        );
      }
    }
  };

  // Wordmark: "Calibrate" typed, "ate" backspaced (last letter first), "8" typed.
  const typed = 'Calibrate'.split('').map((ch, i) => {
    const at = T.type + i * T.typeStep;
    const delAt = i >= 6 ? T.del + (8 - i) * T.delStep : null;
    return (
      <span key={i} className={delAt ? 'c8-k c8-gone' : 'c8-k'} style={{ '--d': ms(at), ...(delAt ? { '--x': ms(delAt) } : null) }}>
        {ch}
      </span>
    );
  });

  return createPortal(
    <div
      ref={rootRef}
      className={`c8-root${skipping ? ' c8-skip' : ''}`}
      style={ROOT_VARS}
      role="status"
      aria-live="polite"
      onPointerDown={skip}
      onAnimationEnd={(e) => e.target === e.currentTarget && e.animationName === 'c8-exit-skip' && finish()}
    >
      <style>{CSS}</style>
      <span className="c8-sr">Loading Calibr8</span>
      {Array.from({ length: STRIPS }, (_, i) => (
        <div
          key={i}
          ref={(el) => {
            stripRefs.current[i] = el;
          }}
          className={`c8-strip ${i % 2 ? 'c8-strip-r' : 'c8-strip-l'}`}
          style={{ top: `${(i * 100) / STRIPS}%` }}
          aria-hidden="true"
        />
      ))}
      <div ref={flashRef} className="c8-flash" aria-hidden="true" />

      <div ref={throughRef} className="c8-through">
        <div className="c8-lockup">
          <svg ref={svgRef} className="c8-svg" viewBox="0 0 200 200" aria-hidden="true">
            <g className="c8-bump">
              <g ref={zoomRef} transform={`translate(100 100) scale(${ZOOM}) translate(-100 -100)`}>
                {DECOS.map((dc, k) => (dc.layer === 'front' ? null : renderDeco(dc, k)))}

                {TREE_POS.map(([x, y], i) => (
                  <circle key={i} className="c8-ripple" cx={x} cy={y} r="6" style={{ '--d': ms(T.node[i]) }} />
                ))}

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
            </g>
          </svg>

          <div className="c8-below" aria-hidden="true">
            <div ref={wordRef} className="c8-word">
              {typed}
              <span className="c8-k c8-eight" style={{ '--d': ms(T.eight) }}>
                8
              </span>
              <span ref={caretRef} className="c8-caret" />
            </div>
            <div ref={tagRef} className="c8-tag">
              {'// dsa · interviews · placements'}
            </div>
          </div>
        </div>
      </div>

      <div ref={hintRef} className="c8-hint" aria-hidden="true">
        {hint}
      </div>
    </div>,
    document.body,
  );
}

/* ─────────────────────────────── Styles ─────────────────────────────── */
const MONO = "'Geist Mono',ui-monospace,'JetBrains Mono',SFMono-Regular,Menlo,monospace";
const CSS = `
.c8-root{position:fixed;inset:0;z-index:100;display:grid;place-items:center;overflow:hidden;
  color:#F5F5F2;-webkit-user-select:none;user-select:none;cursor:default;-webkit-tap-highlight-color:transparent;
  --ink:#0A0A0A;--mark:clamp(200px,42vmin,345px);--lift:calc(var(--mark) * .14);
  --e-out:cubic-bezier(.2,.8,.2,1);--e-io:cubic-bezier(.65,0,.35,1)}
.c8-root *{box-sizing:border-box}
.c8-root.c8-skip{animation:c8-exit-skip ${SKIP_MS}ms var(--e-out) forwards}
@keyframes c8-exit-skip{to{opacity:0;transform:scale(1.03)}}

/* Exit pieces (animated from JS) */
.c8-strip{position:absolute;left:0;right:0;height:calc(${100 / STRIPS}% + 1px);background:var(--ink)}
.c8-strip::after{content:'';position:absolute;top:0;bottom:0;width:1px;background:currentColor;opacity:0}
.c8-strip-l::after{right:0}
.c8-strip-r::after{left:0}
.c8-exiting .c8-strip::after{opacity:.75}
.c8-flash{position:absolute;inset:0;background:currentColor;opacity:0;pointer-events:none}
.c8-hint{position:absolute;left:0;right:0;bottom:clamp(18px,4vh,36px);text-align:center;
  font:500 12px/1 ${MONO};letter-spacing:.06em;color:currentColor;opacity:0;animation:c8-hint 500ms ease ${HINT_AT}ms forwards}
@keyframes c8-hint{to{opacity:.42}}

/* Lockup */
.c8-through{position:relative}
.c8-lockup{position:relative;width:var(--mark);height:var(--mark);animation:c8-lift var(--t-liftDur) var(--e-out) var(--t-lift) both}
@keyframes c8-lift{to{transform:translateY(calc(-1 * var(--lift)))}}

/* Mark */
.c8-svg{display:block;width:100%;height:100%;overflow:visible}
.c8-svg *{transform-box:view-box}
.c8-bump{transform-origin:100px 95px;animation:c8-bump 520ms var(--e-out) var(--t-lock) both}
@keyframes c8-bump{0%{transform:scale(1)}30%{transform:scale(1.06)}100%{transform:scale(1)}}

.c8-line{fill:none;stroke:currentColor;stroke-opacity:.4;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.c8-strong{stroke-opacity:.95}
.c8-wall{fill:none;stroke:currentColor;stroke-opacity:.32;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.c8-label{font:500 5.6px/1 ${MONO};fill:currentColor;fill-opacity:.6}
.c8-caption{font:600 5.2px/1 ${MONO};letter-spacing:.32em;text-transform:uppercase;fill:currentColor;fill-opacity:.55}
.c8-svg .c8-ripple{fill:none;stroke:currentColor;stroke-width:1.2;opacity:0;transform-box:fill-box;transform-origin:center;
  animation:c8-ripple 640ms var(--e-out) var(--d) forwards}
@keyframes c8-ripple{from{opacity:.6;transform:scale(1)}to{opacity:0;transform:scale(3)}}

/* Editor */
.c8-fill{fill:currentColor}
.c8-dim{fill-opacity:.45}
.c8-cut{fill:var(--ink)}
.c8-markline{fill:none;stroke:currentColor;stroke-width:${MARK.stroke};stroke-linejoin:miter}
.c8-window{fill:none;stroke:currentColor;stroke-opacity:.55;stroke-width:1.4;stroke-linejoin:round;stroke-linecap:round}
.c8-rule{fill:none;stroke:currentColor;stroke-opacity:.22;stroke-width:1}
.c8-mono{font-family:${MONO};fill:currentColor}
.c8-tab{font-size:5px;fill-opacity:.6;letter-spacing:.04em}
.c8-gutter{font-size:4.6px;fill-opacity:.35}
.c8-term{font-size:5.4px;fill-opacity:.6}
.c8-strongtext{fill-opacity:1;font-weight:700}
.c8-squiggle{fill:none;stroke:currentColor;stroke-width:1;stroke-linecap:round}
.c8-badge{font-size:4.8px;font-weight:700;fill:var(--ink)}

/* Wordmark: typed */
.c8-below{position:absolute;left:50%;top:72%;transform:translateX(-50%);
  display:flex;flex-direction:column;align-items:center;gap:clamp(10px,1.8vmin,14px);white-space:nowrap;pointer-events:none}
.c8-word{display:flex;align-items:flex-end;font-family:'Geist','Inter',system-ui,sans-serif;font-weight:650;
  font-size:clamp(28px,5.6vmin,50px);line-height:1.1;letter-spacing:-.045em}
.c8-k{display:inline-block;overflow:hidden;max-width:0;animation:c8-type 1ms steps(1,end) var(--d) forwards}
.c8-gone{animation:c8-type 1ms steps(1,end) var(--d) forwards,c8-untype 1ms steps(1,end) var(--x) forwards}
@keyframes c8-type{to{max-width:1em}}
@keyframes c8-untype{to{max-width:0}}
.c8-eight{animation:c8-type 1ms steps(1,end) var(--d) forwards,c8-glint 700ms ease-out var(--d) both}
@keyframes c8-glint{0%{text-shadow:0 0 22px rgba(255,255,255,.9)}100%{text-shadow:0 0 0 rgba(255,255,255,0)}}
.c8-caret{display:inline-block;width:.08em;height:.78em;margin:0 0 .16em .07em;background:currentColor;opacity:0;
  animation:c8-blink 900ms steps(1,end) var(--t-type) infinite}
@keyframes c8-blink{0%{opacity:1}50%{opacity:0}}
.c8-tag{font:500 clamp(10px,1.5vmin,12px)/1 ${MONO};letter-spacing:.06em;color:currentColor;opacity:0;
  animation:c8-tag var(--t-tagDur) var(--e-out) var(--t-tag) forwards}
@keyframes c8-tag{from{opacity:0;transform:translateY(6px)}to{opacity:.5;transform:none}}

.c8-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;

export default IntroSplash;
