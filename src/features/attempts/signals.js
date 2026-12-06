import { useCallback, useEffect, useRef } from 'react';
import { endpoints } from '@/api/endpoints';

/*
 * Editor signals for the diagnostic and bottleneck engine. Privacy by design: only counts and
 * timings leave the browser; never code text and never which keys were pressed (beyond whether
 * a key was a delete). Sent in small batches every 15 s and when the tab is hidden.
 */

const FLUSH_MS = 15_000;
const TICK_MS = 5_000;
const IDLE_MS = 60_000; // no interaction for this long: not counted as active time
const LARGE_DELETE_CHARS = 80;

const empty = () => ({ activeMs: 0, keystrokes: 0, deleteKeys: 0, pastes: 0, pasteChars: 0, largeDeletes: 0, focusLosses: 0, hintViews: 0 });

export function useAttemptSignals(attemptId) {
  const s = useRef({ startedAt: Date.now(), lastInput: 0, firstEditMs: null, firstEditSent: false, hintBeforeEdit: false, hintSent: false, counts: empty() });

  const flush = useCallback(
    (keepalive = false) => {
      if (!attemptId) return;
      const st = s.current;
      const body = Object.fromEntries(Object.entries(st.counts).filter(([, v]) => v > 0));
      if (st.firstEditMs != null && !st.firstEditSent) body.firstEditMs = st.firstEditMs;
      if (st.hintBeforeEdit && !st.hintSent) body.hintBeforeEdit = true;
      if (!Object.keys(body).length) return;
      st.counts = empty();
      st.firstEditSent ||= body.firstEditMs != null;
      st.hintSent ||= body.hintBeforeEdit === true;
      endpoints.attemptSignals?.(attemptId, body, { keepalive }); // absent in mock mode
    },
    [attemptId],
  );

  useEffect(() => {
    if (!attemptId) return undefined;
    s.current.startedAt = Date.now();
    let lastTick = Date.now();
    const tick = setInterval(() => {
      const now = Date.now();
      if (document.visibilityState === 'visible' && now - s.current.lastInput < IDLE_MS) s.current.counts.activeMs += now - lastTick;
      lastTick = now;
    }, TICK_MS);
    const timer = setInterval(() => flush(), FLUSH_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        s.current.counts.focusLosses += 1;
        flush(true);
      }
    };
    const onHide = () => flush(true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onHide);
    return () => {
      clearInterval(tick);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onHide);
      flush(true);
    };
  }, [attemptId, flush]);

  /** Pass to CodeEditor's onMount (compose with any other onMount). */
  const onEditorMount = useCallback((editor) => {
    const st = s.current;
    const touch = () => {
      st.lastInput = Date.now();
    };
    editor.onKeyDown((e) => {
      touch();
      st.counts.keystrokes += 1;
      const k = e.browserEvent?.key;
      if (k === 'Backspace' || k === 'Delete') st.counts.deleteKeys += 1;
    });
    editor.onDidPaste((e) => {
      touch();
      st.counts.pastes += 1;
      st.counts.pasteChars += editor.getModel()?.getValueLengthInRange(e.range) ?? 0;
    });
    editor.onDidChangeModelContent((e) => {
      if (e.isFlush) return; // value set by the app (starter code, language switch), not typed
      touch();
      if (st.firstEditMs == null) st.firstEditMs = Date.now() - st.startedAt;
      for (const c of e.changes) {
        if (c.rangeLength >= LARGE_DELETE_CHARS && c.text.length < c.rangeLength / 4) st.counts.largeDeletes += 1;
      }
    });
  }, []);

  /** Call when the user opens the hints. */
  const noteHintView = useCallback(() => {
    const st = s.current;
    st.counts.hintViews += 1;
    if (st.firstEditMs == null) st.hintBeforeEdit = true;
  }, []);

  return { onEditorMount, noteHintView };
}
