import { SCORING } from '@/config';

/**
 * Client-side mirror of the rating maths, used for previews and tests only.
 * The server is the source of truth (Elo-style now, Glicko-2 later — Roadmap P3).
 */

/** Expected chance of success for a user against a problem difficulty rating. */
export function expectedSuccess(userRating, problemRating) {
  return 1 / (1 + 10 ** ((problemRating - userRating) / 400));
}

/** Problem rating that gives the target success chance (~150 below for 70%). */
export function problemRatingForTarget(userRating, target = 0.7) {
  return Math.round(userRating - 400 * Math.log10(target / (1 - target)));
}

/**
 * One rating update.
 * - first 10 rated results move more (high uncertainty)
 * - failed stretch / sample questions never lower the rating
 * - hints reduce the gain, never the base rating
 */
export function updateRating({ rating, problemRating, tierReached, ratedCount = 0, kind = 'daily', hintsUsed = 0 }) {
  const k = ratedCount < 10 ? 64 : 24;
  const actual = SCORING.ratingResult[tierReached] ?? 0;
  let delta = k * (actual - expectedSuccess(rating, problemRating));
  if (delta < 0 && (kind === 'stretch' || kind === 'sample')) delta = 0;
  if (delta > 0 && hintsUsed > 0) delta *= 1 - Math.min(0.6, hintsUsed * 0.2);
  return Math.round(rating + delta);
}
