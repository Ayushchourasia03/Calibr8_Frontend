import { describe, expect, it } from 'vitest';
import { creditForImprovement, hintCost, hintPenalty, readiness, scoreFor, tierFor, tierProgress } from '@/lib/scoring';

describe('scoring (Spec 8.3)', () => {
  it('awards the tier share of the problem score', () => {
    expect(scoreFor({ difficulty: 'medium', tierReached: 1 })).toBe(7.5);
    expect(scoreFor({ difficulty: 'medium', tierReached: 2 })).toBe(16.3);
    expect(scoreFor({ difficulty: 'medium', tierReached: 3 })).toBe(25);
  });
  it('multiplies strict mode by 1.5 (Appendix A: 37.5)', () => {
    expect(scoreFor({ difficulty: 'medium', tierReached: 3, mode: 'strict' })).toBe(37.5);
  });
  it('subtracts hint costs in relaxed mode and never goes below zero', () => {
    expect(hintCost(25, 1)).toBe(1.3);
    expect(hintPenalty(25, 3)).toBe(8.8);
    expect(scoreFor({ basePoints: 25, tierReached: 3, hintsUsed: 3 })).toBe(16.3);
    expect(scoreFor({ basePoints: 10, tierReached: 2, hintsUsed: 3 })).toBe(3);
    expect(scoreFor({ basePoints: 10, tierReached: 1, hintsUsed: 3 })).toBe(0);
    expect(scoreFor({ basePoints: 10, tierReached: 0, hintsUsed: 3 })).toBe(0);
  });
  it('credits only the improvement on a re-solve', () => {
    expect(creditForImprovement(16, 25)).toBe(9);
    expect(creditForImprovement(25, 16)).toBe(0);
  });
});

describe('tiers (Spec 9.2)', () => {
  it('maps rating bands', () => {
    expect(tierFor(850).name).toBe('Seed');
    expect(tierFor(900).name).toBe('Sprout');
    expect(tierFor(1184).name).toBe('Spark');
    expect(tierFor(1700).name).toBe('Pulsar');
    expect(tierFor(1900).name).toBe('Zenith');
  });
  it('reports progress through the band and the next step up', () => {
    const p = tierProgress(1184);
    expect(p.rank.name).toBe('Spark 2');
    expect(p.next.name).toBe('Spark 3');
    expect(p.toNext).toBe(50);
    expect(p.nextTier.name).toBe('Flame');
    expect(p.progress).toBeCloseTo(0.42, 2);
  });
});

describe('track readiness (Engineering Design 11.10)', () => {
  it('is a capped weighted sum', () => {
    expect(readiness([{ weight: 0.5, value: 2000, target: 1000 }, { weight: 0.5, value: 500, target: 1000 }])).toBeCloseTo(0.75);
  });
});
