import { SCORING, TIERS, TRACKS } from '@/config';

/** Points for one result. Never below zero. (Spec 8.3) */
export function scoreFor({ difficulty, basePoints, tierReached, mode = 'relaxed', hintsUsed = 0 }) {
  const problemScore = basePoints ?? SCORING.basePoints[difficulty] ?? 0;
  const share = SCORING.tierShare[tierReached] ?? 0;
  const mult = SCORING.modeMultiplier[mode] ?? 1;
  const penalty = mode === 'strict' ? 0 : rawPenalty(problemScore, hintsUsed);
  return round1(Math.max(0, problemScore * share * mult - penalty));
}

/** Total cost of the first `count` hints, as points of the problem score. */
export function hintPenalty(problemScore, count) {
  return round1(rawPenalty(problemScore, count));
}
const rawPenalty = (problemScore, count) => SCORING.hintCost.slice(0, count).reduce((s, c) => s + c * problemScore, 0);

/** Cost of opening hint number `level` (1-based). */
export function hintCost(problemScore, level) {
  return round1((SCORING.hintCost[level - 1] ?? 0) * problemScore);
}

/** Solve ladder: improving an old result credits only the difference. */
export function creditForImprovement(previousBest, newScore) {
  return round1(Math.max(0, newScore - (previousBest ?? 0)));
}

export function tierFor(rating) {
  let t = TIERS[0];
  for (const tier of TIERS) if (rating >= tier.min) t = tier;
  return t;
}

/** Progress (0..1) through the current tier band, and the next tier. */
export function tierProgress(rating) {
  const i = TIERS.indexOf(tierFor(rating));
  const next = TIERS[i + 1];
  if (!next) return { tier: TIERS[i], next: null, progress: 1, toNext: 0 };
  const lo = Number.isFinite(TIERS[i].min) ? TIERS[i].min : next.min - 200;
  return {
    tier: TIERS[i],
    next,
    progress: Math.min(1, Math.max(0, (rating - lo) / (next.min - lo))),
    toNext: Math.max(0, next.min - rating),
  };
}

/** readiness = Σ weight × min(1, value / target)  (Engineering Design 11.10) */
export function readiness(components) {
  return components.reduce((s, c) => s + c.weight * Math.min(1, c.target ? c.value / c.target : 0), 0);
}
export const isTrackOpen = (r) => r >= TRACKS.openAt;

const round1 = (n) => Math.round((n + Number.EPSILON) * 10) / 10;
