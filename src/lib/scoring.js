import { SCORING, TIER_BAND, TIER_STEPS, TIERS, TRACKS } from '@/config';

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

/** Lowest rating of a tier's band (Seed has no floor, so it borrows one band below Sprout). */
const floorOf = (tier) => (Number.isFinite(tier.min) ? tier.min : TIERS[1].min - TIER_BAND);
/** Lowest rating of step 1..3 inside a tier: +0, +67, +134. */
const stepMin = (tier, step) => floorOf(tier) + Math.ceil(((step - 1) * TIER_BAND) / TIER_STEPS);

/** Full rank for a rating: tier, step 1..3 and the display name ("Spark 2"). */
export function rankFor(rating) {
  const tier = tierFor(rating);
  const step = Math.min(TIER_STEPS, Math.max(1, Math.floor(((rating - floorOf(tier)) * TIER_STEPS) / TIER_BAND) + 1));
  return { tier, step, name: `${tier.name} ${step}`, min: stepMin(tier, step) };
}

/** Every step of every tier, lowest first: [{ tier, step, name, min }]. */
export const RANK_STEPS = TIERS.flatMap((tier) => Array.from({ length: TIER_STEPS }, (_, k) => ({ tier, step: k + 1, name: `${tier.name} ${k + 1}`, min: stepMin(tier, k + 1) })));

/** Tier name from a rank name ("Spark 2" → "Spark"). */
export const tierName = (rank = '') => String(rank).split(' ')[0];

/**
 * Where a rating sits: progress (0..1) through the current tier band, the rank,
 * and the next step up (next sub-tier, or the next tier's step 1).
 */
export function tierProgress(rating) {
  const rank = rankFor(rating);
  const i = TIERS.indexOf(rank.tier);
  const lo = floorOf(rank.tier);
  const at = RANK_STEPS.findIndex((r) => r.name === rank.name);
  const next = RANK_STEPS[at + 1] && rating < RANK_STEPS[at + 1].min ? RANK_STEPS[at + 1] : null;
  return {
    tier: rank.tier,
    rank,
    nextTier: TIERS[i + 1] ?? null,
    next,
    progress: TIERS[i + 1] || rating < lo + TIER_BAND ? Math.min(1, Math.max(0, (rating - lo) / TIER_BAND)) : 1,
    toNext: next ? Math.max(0, next.min - rating) : 0,
  };
}

/** readiness = Σ weight × min(1, value / target)  (Engineering Design 11.10) */
export function readiness(components) {
  return components.reduce((s, c) => s + c.weight * Math.min(1, c.target ? c.value / c.target : 0), 0);
}
export const isTrackOpen = (r) => r >= TRACKS.openAt;

const round1 = (n) => Math.round((n + Number.EPSILON) * 10) / 10;
