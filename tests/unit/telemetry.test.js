import { describe, expect, it } from 'vitest';
import { createTypingStats } from '@/features/strict-mode/telemetry';

describe('typing telemetry (privacy)', () => {
  it('summarises timings and counts only', () => {
    const t = createTypingStats();
    [0, 100, 250, 400, 7000].forEach((ms, i) => t.record(ms, i === 2));
    const out = t.flush();
    expect(Object.keys(out).sort()).toEqual(['backspaceRatio', 'keys', 'p25', 'p50', 'p75', 'pauses']);
    expect(out.keys).toBe(5);
    expect(out.pauses).toBe(1);
    expect(t.flush().keys).toBe(0);
  });
});
