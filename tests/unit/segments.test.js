import { describe, expect, it } from 'vitest';
import { coverage, maxAllowedTime, mergeSegments } from '@/lib/segments';

describe('video watch tracking (Spec 12.1)', () => {
  it('merges overlapping segments', () => {
    expect(mergeSegments([[10, 20], [0, 12], [30, 40]])).toEqual([[0, 20], [30, 40]]);
  });
  it('computes coverage of the duration', () => {
    expect(coverage([[0, 45], [40, 90]], 100)).toBeCloseTo(0.9);
  });
  it('only allows seeking within the contiguous watched range', () => {
    expect(maxAllowedTime([[0, 30], [50, 60]])).toBe(30);
    expect(maxAllowedTime([[5, 30]])).toBe(0);
  });
});
