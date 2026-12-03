/** Merge watched [start, end] segments (seconds) — mirrors the server's video_progress merge. */
export function mergeSegments(segments) {
  const s = [...segments].filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  const out = [];
  for (const [a, b] of s) {
    const last = out[out.length - 1];
    if (last && a <= last[1] + 0.5) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}

export function coverage(segments, duration) {
  if (!duration) return 0;
  const total = mergeSegments(segments).reduce((sum, [a, b]) => sum + (Math.min(b, duration) - Math.max(a, 0)), 0);
  return Math.min(1, total / duration);
}

/** Furthest point a viewer may seek to: the end of the segment that starts at 0. */
export function maxAllowedTime(segments) {
  const m = mergeSegments(segments);
  return m.length && m[0][0] <= 0.5 ? m[0][1] : 0;
}
