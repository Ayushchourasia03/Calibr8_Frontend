/*
 * Drawings of systems, written as text between ```diagram fences of a lesson:
 *
 *   col phone:client Students            one line per column, from left to right; on phones from top to bottom
 *   col a1:server App 1 ; a2:server App 2    up to three boxes in a column, _ keeps a place empty
 *   phone > a1 > db                      arrows; > asks, ~> sends and does not wait, <> both ways
 *   step phone a1 : What happens here.   walks along the arrows, one step at a time
 *   new db -phone>a1 : What is added.    builds the drawing up instead; -x or -x>y takes a box or an arrow away,
 *                                        and x>y brings an arrow back
 *   note One line under a drawing that has no steps.
 */
export const PARTS = ['client', 'server', 'service', 'balance', 'cache', 'data', 'queue', 'worker', 'files', 'cdn', 'outside', 'socket', 'search', 'lock', 'watch', 'id'];

export function parseDiagram(lines) {
  const out = { cols: [], edges: [], frames: [], grows: false, note: '' };
  for (const line of lines.map((l) => l.trim()).filter(Boolean)) {
    const [, word, rest] = line.match(/^(col|step|new|note)\s+(.*)$/) ?? [];
    if (word === 'col') {
      out.cols.push(rest.split(';').map((c) => {
        const [, id, kind, label] = c.trim().match(/^(\w+):(\w+)\s+(.+)$/) ?? [];
        return id ? { id, kind, label } : null;
      }));
    } else if (word === 'note') out.note = rest;
    else if (word) {
      const at = rest.indexOf(' : ');
      const names = rest.slice(0, at).split(/\s+/);
      out.grows ||= word === 'new';
      out.frames.push({ ids: names.filter((n) => !/^-|>/.test(n)), back: names.filter((n) => /^[^-].*>/.test(n)), gone: names.filter((n) => n.startsWith('-')).map((n) => n.slice(1)), text: rest.slice(at + 3) });
    } else {
      const parts = line.split(/\s+(<>|~>|>)\s+/);
      for (let i = 0; i + 2 < parts.length; i += 2) out.edges.push({ from: parts[i], to: parts[i + 2], kind: { '>': 'ask', '~>': 'send', '<>': 'both' }[parts[i + 1]] });
    }
  }
  return out;
}

/** A label on one or two lines. */
export function wrapLabel(label, max = 13) {
  const words = label.split(' ');
  if (label.length <= max || words.length === 1) return [label];
  const longest = (lines) => Math.max(...lines.map((l) => l.length));
  return words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
    .reduce((best, lines) => (longest(lines) < longest(best) ? lines : best));
}

/** Where every box and arrow goes. `down` is the narrow version: the columns become rows. */
export function layoutDiagram({ cols, edges }, down = false) {
  const w = 104;
  const h = down ? 74 : 78;
  const side = down ? 12 : 22; // between boxes of one column
  const most = Math.max(...cols.map((c) => c.length));
  const gap = down ? 34 : Math.min(84, (660 - cols.length * w) / Math.max(1, cols.length - 1));
  const width = down ? 3 * w + 2 * side : cols.length * w + (cols.length - 1) * gap;
  const height = down ? cols.length * h + (cols.length - 1) * gap : most * h + (most - 1) * side;
  const boxes = new Map();
  cols.forEach((cells, c) => {
    const size = down ? w : h;
    const start = ((down ? width : height) - cells.length * size - (cells.length - 1) * side) / 2;
    cells.forEach((cell, r) => {
      if (!cell) return;
      const across = start + r * (size + side);
      boxes.set(cell.id, { ...cell, col: c, x: down ? across : c * (w + gap), y: down ? c * (h + gap) : across, w, h });
    });
  });
  const wires = edges.filter((e) => boxes.has(e.from) && boxes.has(e.to)).map((e) => {
    const [a, b] = [boxes.get(e.from), boxes.get(e.to)];
    const same = a.col === b.col;
    const flat = same === down; // leaves from the left or right side
    const dir = (flat ? a.x < b.x : a.y < b.y) ? 1 : -1;
    const p = flat ? [dir > 0 ? a.x + w : a.x, a.y + h / 2] : [a.x + w / 2, dir > 0 ? a.y + h : a.y];
    const q = flat ? [dir > 0 ? b.x : b.x + w, b.y + h / 2] : [b.x + w / 2, dir > 0 ? b.y : b.y + h];
    const end = 3 * dir;
    const [s, t] = flat ? [[p[0] + end, p[1]], [q[0] - end, q[1]]] : [[p[0], p[1] + end], [q[0], q[1] - end]];
    const c1 = flat ? [(s[0] + t[0]) / 2, s[1]] : [s[0], (s[1] + t[1]) / 2];
    const c2 = flat ? [(s[0] + t[0]) / 2, t[1]] : [t[0], (s[1] + t[1]) / 2];
    return { ...e, points: [s, c1, c2, t] };
  });
  return { width, height, boxes: [...boxes.values()], wires };
}

export const wirePath = ([s, c, d, t]) => `M${s.map(Math.round)}C${[...c, ...d, ...t].map(Math.round)}`;

const joins = (e, a, b) => (e.from === a && e.to === b) || (e.from === b && e.to === a);

/** What is on the drawing at one step: ids shown, ids in focus, and the arrows travelled, in order. */
export function frameAt({ cols, edges, frames, grows }, at) {
  const ids = cols.flat().filter(Boolean).map((c) => c.id);
  const now = frames[at];
  if (!now) return { shown: new Set(ids), on: new Set(), cut: [], path: [] };
  if (grows) {
    const past = frames.slice(0, at + 1);
    const shown = new Set();
    for (const f of past) { f.ids.forEach((i) => shown.add(i)); f.gone.forEach((i) => shown.delete(i)); }
    const cut = [...past.reduce((set, f) => { f.gone.forEach((g) => set.add(g)); f.back.forEach((g) => set.delete(g)); return set; }, new Set())];
    return { shown, on: new Set(at ? now.ids : []), cut, path: [] };
  }
  const path = now.ids.slice(1).map((b, i) => {
    const a = now.ids[i];
    const index = edges.findIndex((e) => joins(e, a, b));
    return { index, back: edges[index]?.from === b };
  }).filter((p) => p.index >= 0);
  return { shown: new Set(ids), on: new Set(now.ids), cut: [], path };
}

/** The drawing in words, for people who cannot see it. */
export function describeDiagram({ cols, edges }) {
  const name = new Map(cols.flat().filter(Boolean).map((c) => [c.id, c.label]));
  const verb = { ask: 'to', send: 'sends to', both: 'and' };
  return `Drawing. ${edges.map((e) => `${name.get(e.from)} ${verb[e.kind]} ${name.get(e.to)}`).join('; ')}.`;
}
