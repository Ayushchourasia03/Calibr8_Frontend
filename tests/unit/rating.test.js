import { describe, expect, it } from 'vitest';
import { expectedSuccess, problemRatingForTarget, updateRating } from '@/lib/rating';

describe('rating', () => {
  it('targets ~70% success about 150 below the user (Spec 7.1)', () => {
    const r = problemRatingForTarget(1400, 0.7);
    expect(1400 - r).toBeGreaterThan(140);
    expect(1400 - r).toBeLessThan(155);
    expect(expectedSuccess(1400, r)).toBeCloseTo(0.7, 2);
  });
  it('never lowers the rating for a failed stretch or sample question', () => {
    expect(updateRating({ rating: 1200, problemRating: 1300, tierReached: 0, kind: 'stretch' })).toBe(1200);
    expect(updateRating({ rating: 1200, problemRating: 1300, tierReached: 0, kind: 'sample' })).toBe(1200);
  });
  it('moves more during the first 10 results', () => {
    const early = updateRating({ rating: 1200, problemRating: 1200, tierReached: 3, ratedCount: 2 });
    const later = updateRating({ rating: 1200, problemRating: 1200, tierReached: 3, ratedCount: 40 });
    expect(early - 1200).toBeGreaterThan(later - 1200);
  });
  it('hints reduce the gain but never the base rating', () => {
    const clean = updateRating({ rating: 1200, problemRating: 1200, tierReached: 3, ratedCount: 40 });
    const hinted = updateRating({ rating: 1200, problemRating: 1200, tierReached: 3, ratedCount: 40, hintsUsed: 2 });
    expect(hinted).toBeLessThan(clean);
    expect(hinted).toBeGreaterThanOrEqual(1200);
  });
});
