import { describe, expect, it } from 'vitest';
import { guardReducer, initialGuardState, PHASE } from '@/features/strict-mode/guard';

const rules = { awaySeconds: 15, longAwaysToLock: 2, largeInsertionChars: 30 };
const run = (actions, s = initialGuardState(rules)) => actions.reduce(guardReducer, s);
const away = (from, seconds, reason = 'hidden') => [
  { type: 'LEAVE', reason, at: from },
  { type: 'RETURN', at: from + seconds * 1000 },
];

describe('strict-mode guard (Engineering Design 6.4)', () => {
  it('starts only after fullscreen', () => {
    expect(run([]).phase).toBe(PHASE.OPENED);
    expect(run([{ type: 'ENTER_FULLSCREEN' }]).phase).toBe(PHASE.ACTIVE);
  });
  it('only logs a glance under 15 seconds', () => {
    const s = run([{ type: 'ENTER_FULLSCREEN' }, ...away(0, 10)]);
    expect(s.phase).toBe(PHASE.ACTIVE);
    expect(s.counts.shortAways).toBe(1);
    expect(s.longAways).toBe(0);
  });
  it('warns on the first long absence and locks on the second', () => {
    const warned = run([{ type: 'ENTER_FULLSCREEN' }, ...away(0, 20)]);
    expect(warned.phase).toBe(PHASE.WARNED);
    const locked = run([...away(100_000, 16)], warned);
    expect(locked.phase).toBe(PHASE.LOCKED);
    expect(locked.notice).toBe('locked');
  });
  it('clears the fullscreen request once the page is fullscreen again', () => {
    const left = [{ type: 'ENTER_FULLSCREEN' }, { type: 'LEAVE', reason: 'fullscreen-exit', at: 0 }, { type: 'REQUIRE_FULLSCREEN' }];
    expect(run(left).notice).toBe('fullscreen');
    const back = run([...left, { type: 'ENTER_FULLSCREEN', at: 3000 }]);
    expect(back.phase).toBe(PHASE.ACTIVE);
    expect(back.notice).toBeNull();
    // a long absence still gets its warning instead
    expect(run([...left, { type: 'ENTER_FULLSCREEN', at: 20_000 }]).notice).toBe('warned');
  });

  it('treats a fullscreen exit like leaving the tab', () => {
    const s = run([{ type: 'ENTER_FULLSCREEN' }, ...away(0, 30, 'fullscreen-exit')]);
    expect(s.phase).toBe(PHASE.WARNED);
    expect(s.counts.fullscreenExits).toBe(1);
  });
  it('allows paste only of text copied inside the editor', () => {
    let s = run([{ type: 'ENTER_FULLSCREEN' }, { type: 'PASTE', text: 'from outside' }]);
    expect(s.counts.pasteBlocked).toBe(1);
    expect(s.notice).toBe('paste-blocked');
    s = run([{ type: 'COPY', text: 'mx.append(r)' }, { type: 'PASTE', text: 'mx.append(r)' }], s);
    expect(s.counts.pasteAllowed).toBe(1);
  });
  it('flags large insertions that did not come from a recognised source', () => {
    const s = run([
      { type: 'INSERT', size: 120, source: 'unknown' },
      { type: 'INSERT', size: 120, source: 'internal-paste' },
      { type: 'INSERT', size: 4, source: 'typing' },
    ]);
    expect(s.counts.largeInsertions).toBe(1);
  });
  it('a paid unlock continues with one long absence on record', () => {
    const locked = run([{ type: 'ENTER_FULLSCREEN' }, ...away(0, 20), ...away(60_000, 20)]);
    const s = run([{ type: 'UNLOCKED' }], locked);
    expect(s.phase).toBe(PHASE.WARNED);
    expect(run([...away(200_000, 20)], s).phase).toBe(PHASE.LOCKED);
  });
});
