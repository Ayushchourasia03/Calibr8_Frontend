/**
 * Strict-mode guard: a PURE state machine (no DOM, fully unit-tested).
 * Mirrors the server's attempt state machine (Engineering Design 6.4):
 *   OPENED → ACTIVE (fullscreen entered from a user gesture)
 *   ACTIVE → AWAY (tab hidden, window blur or fullscreen exit)
 *   AWAY → back within 15 s: logged only · over 15 s: WARNED (1st) / LOCKED (2nd)
 *   LOCKED → ACTIVE only after a paid unlock (ledger spend on the server)
 * The server stays in charge: it also measures gaps in heartbeats and uses the
 * larger of the two. This client copy drives the UI and the telemetry summary.
 */
import { STRICT } from '@/config';

export const PHASE = { OPENED: 'OPENED', ACTIVE: 'ACTIVE', AWAY: 'AWAY', WARNED: 'WARNED', LOCKED: 'LOCKED', SUBMITTED: 'SUBMITTED' };

export function initialGuardState(rules = STRICT) {
  return {
    rules,
    phase: PHASE.OPENED,
    resume: PHASE.ACTIVE, // phase to return to after a short absence
    awaySince: null,
    awayReason: null,
    longAways: 0,
    lastAwaySeconds: 0,
    internalClipboard: '',
    counts: { pasteBlocked: 0, pasteAllowed: 0, largeInsertions: 0, shortAways: 0, longAways: 0, fullscreenExits: 0, awaySeconds: 0 },
    fullscreenWaived: false, // the browser cannot go fullscreen, so coming back does not need it
    notice: null, // 'paste-blocked' | 'warned' | 'locked' | 'fullscreen' — what the UI should show
  };
}

export function guardReducer(s, a) {
  const { rules } = s;
  switch (a.type) {
    case 'ENTER_FULLSCREEN':
      if (s.phase === PHASE.LOCKED || s.phase === PHASE.SUBMITTED) return s;
      // back in fullscreen: that request is answered, whether the time away was short or long
      if (s.phase === PHASE.AWAY) return guardReducer({ ...s, notice: s.notice === 'fullscreen' ? null : s.notice, fullscreenWaived: s.fullscreenWaived || !!a.waived }, { type: 'RETURN', at: a.at });
      return { ...s, phase: s.phase === PHASE.OPENED ? PHASE.ACTIVE : s.phase, fullscreenWaived: s.fullscreenWaived || !!a.waived, notice: s.notice === 'fullscreen' ? null : s.notice };

    case 'LEAVE': {
      // reason: 'hidden' | 'blur' | 'fullscreen-exit'
      if (![PHASE.ACTIVE, PHASE.WARNED].includes(s.phase)) return s;
      const counts = a.reason === 'fullscreen-exit' ? { ...s.counts, fullscreenExits: s.counts.fullscreenExits + 1 } : s.counts;
      return { ...s, phase: PHASE.AWAY, resume: s.phase, awaySince: a.at, awayReason: a.reason, counts };
    }

    case 'RETURN': {
      if (s.phase !== PHASE.AWAY) return s;
      const seconds = Math.max(0, (a.at - s.awaySince) / 1000);
      const counts = { ...s.counts, awaySeconds: Math.round(s.counts.awaySeconds + seconds) };
      if (seconds <= rules.awaySeconds) {
        // a short glance is only logged
        return { ...s, phase: s.resume, awaySince: null, lastAwaySeconds: seconds, counts: { ...counts, shortAways: counts.shortAways + 1 } };
      }
      const longAways = s.longAways + 1;
      const locked = longAways >= rules.longAwaysToLock;
      return {
        ...s,
        phase: locked ? PHASE.LOCKED : PHASE.WARNED,
        awaySince: null,
        longAways,
        lastAwaySeconds: seconds,
        counts: { ...counts, longAways: counts.longAways + 1 },
        notice: locked ? 'locked' : 'warned',
      };
    }

    case 'COPY':
      return { ...s, internalClipboard: a.text ?? '' };

    case 'PASTE': {
      const allowed = pasteAllowed(s, a.text);
      return allowed
        ? { ...s, counts: { ...s.counts, pasteAllowed: s.counts.pasteAllowed + 1 } }
        : { ...s, counts: { ...s.counts, pasteBlocked: s.counts.pasteBlocked + 1 }, notice: 'paste-blocked' };
    }

    case 'INSERT': {
      // size = characters inserted in one change; source = 'typing' | 'internal-paste' | 'undo' | 'auto' | 'unknown'
      const recognised = ['internal-paste', 'undo', 'redo', 'auto'].includes(a.source);
      if (a.size >= rules.largeInsertionChars && !recognised) return { ...s, counts: { ...s.counts, largeInsertions: s.counts.largeInsertions + 1 } };
      return s;
    }

    case 'UNLOCKED':
      // paid unlock: continue with one long absence on record
      return s.phase === PHASE.LOCKED ? { ...s, phase: PHASE.WARNED, longAways: rules.longAwaysToLock - 1, notice: null } : s;

    case 'SUBMIT':
      return { ...s, phase: PHASE.SUBMITTED };

    case 'DISMISS':
      return { ...s, notice: s.phase === PHASE.LOCKED ? 'locked' : null };

    case 'REQUIRE_FULLSCREEN':
      return { ...s, notice: 'fullscreen' };

    default:
      return s;
  }
}

/** Seconds the user has currently been away (for a live countdown). */
export function awayFor(s, now) {
  return s.phase === PHASE.AWAY && s.awaySince ? (now - s.awaySince) / 1000 : 0;
}

/** Is the user really back? Visible and focused, and in fullscreen unless this browser has none. */
export const canReturn = (s, { visible, focused, fullscreen }) => visible && focused && (fullscreen || s.fullscreenWaived);

/** Can this paste go through? Pure helper used by the DOM layer before preventDefault. */
export const pasteAllowed = (s, text) => !!s.rules?.allowOutsidePaste || (!!text && text === s.internalClipboard);
