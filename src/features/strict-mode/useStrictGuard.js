import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { endpoints } from '@/api/endpoints';
import { STRICT } from '@/config';
import { canReturn, guardReducer, initialGuardState, pasteAllowed, PHASE } from './guard';
import { createTypingStats } from './telemetry';

/**
 * Attaches the strict-mode guard to the page and the editor.
 * Browser APIs live here; the rules live in guard.js.
 * Honest limit: a browser cannot stop a second device or screen. The guard raises
 * the cost of cheating and produces signals; the server's risk score does the rest.
 */
export function useStrictGuard({ attemptId, editorRoot, accommodation = false, enabled = true }) {
  const [state, dispatch] = useReducer(guardReducer, undefined, () => initialGuardState(STRICT));
  const stateRef = useRef(state);
  stateRef.current = state;
  const typing = useRef(createTypingStats());
  const seq = useRef(0);
  const pendingPaste = useRef(0);

  // ---- tab, focus and fullscreen ----
  useEffect(() => {
    if (!enabled) return;
    const leave = (reason) => dispatch({ type: 'LEAVE', reason, at: Date.now() });
    const back = () => {
      const now = { visible: document.visibilityState === 'visible', focused: document.hasFocus(), fullscreen: !!document.fullscreenElement };
      if (canReturn(stateRef.current, now)) dispatch({ type: 'RETURN', at: Date.now() });
    };
    const onVis = () => (document.visibilityState === 'hidden' ? leave('hidden') : back());
    const onBlur = () => leave('blur'); // clicking onto another monitor counts, by design
    const onFs = () => {
      if (document.fullscreenElement) dispatch({ type: 'ENTER_FULLSCREEN', at: Date.now() });
      else if (stateRef.current.phase !== PHASE.SUBMITTED) {
        leave('fullscreen-exit');
        dispatch({ type: 'REQUIRE_FULLSCREEN' });
      }
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', back);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', back);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, [enabled]);

  // ---- paste, drop, copy, context menu, key timing ----
  useEffect(() => {
    if (!enabled) return;
    const inEditor = (e) => editorRoot.current?.contains(e.target);
    const onPaste = (e) => {
      const text = e.clipboardData?.getData('text/plain') ?? '';
      if (pasteAllowed(stateRef.current, text)) {
        pendingPaste.current = text.length;
        dispatch({ type: 'PASTE', text });
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      dispatch({ type: 'PASTE', text });
    };
    const onDrop = (e) => {
      if (STRICT.allowOutsidePaste) return dispatch({ type: 'PASTE', text: '' });
      e.preventDefault();
      e.stopPropagation();
      dispatch({ type: 'PASTE', text: '' });
    };
    const onCopy = (e) => {
      if (!inEditor(e)) return;
      const text = window.getSelection()?.toString() ?? '';
      // Monaco keeps its own selection; the editor mount also reports copies (see onEditorMount)
      if (text) dispatch({ type: 'COPY', text });
    };
    const onContext = (e) => !STRICT.allowOutsidePaste && inEditor(e) && e.preventDefault();
    const onKey = (e) => inEditor(e) && typing.current.record(performance.now(), e.key === 'Backspace' || e.key === 'Delete');
    document.addEventListener('paste', onPaste, true);
    document.addEventListener('drop', onDrop, true);
    document.addEventListener('copy', onCopy, true);
    document.addEventListener('contextmenu', onContext, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('paste', onPaste, true);
      document.removeEventListener('drop', onDrop, true);
      document.removeEventListener('copy', onCopy, true);
      document.removeEventListener('contextmenu', onContext, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [enabled, editorRoot]);

  // ---- heartbeat every 5 s with the telemetry batch; beacon on page hide ----
  const payload = useCallback(() => {
    const s = stateRef.current;
    return { seq: ++seq.current, at: Date.now(), phase: s.phase, counts: s.counts, fullscreenWaived: s.fullscreenWaived, typing: typing.current.flush(), accommodation };
  }, [accommodation]);
  useEffect(() => {
    if (!enabled || !attemptId) return;
    const id = setInterval(() => endpoints.heartbeat(attemptId, payload()).catch(() => {}), STRICT.heartbeatMs);
    const onHide = () => endpoints.heartbeatBeacon(attemptId, payload());
    window.addEventListener('pagehide', onHide);
    return () => {
      clearInterval(id);
      window.removeEventListener('pagehide', onHide);
    };
  }, [enabled, attemptId, payload]);

  /** Hook Monaco's own events: copies, and large insertions that did not come from a recognised source. */
  const onEditorMount = useCallback((editor) => {
    editor.onDidChangeModelContent((e) => {
      for (const c of e.changes) {
        let source = 'typing';
        if (e.isUndoing) source = 'undo';
        else if (e.isRedoing) source = 'redo';
        else if (pendingPaste.current && c.text.length === pendingPaste.current) {
          source = 'internal-paste';
          pendingPaste.current = 0;
        } else if (c.text.length > 1 && /^\s*$/.test(c.text)) source = 'auto'; // auto-indent
        dispatch({ type: 'INSERT', size: c.text.length, source });
      }
    });
    editor.onKeyDown((e) => {
      if ((e.ctrlKey || e.metaKey) && (e.keyCode === 33 || e.keyCode === 54)) {
        // Ctrl/Cmd+C or X inside Monaco: remember the selection as the internal clipboard
        const sel = editor.getModel()?.getValueInRange(editor.getSelection()) ?? '';
        if (sel) dispatch({ type: 'COPY', text: sel });
      }
    });
  }, []);

  const [refused, setRefused] = useState(false); // the browser said no to fullscreen
  const enterFullscreen = useCallback(async () => {
    setRefused(false);
    try {
      // already fullscreen: browsers send no event then, so the state is updated here and not only in onFs
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      dispatch({ type: 'ENTER_FULLSCREEN', at: Date.now() });
    } catch {
      setRefused(true);
    }
  }, []);

  return { state, dispatch, enterFullscreen, refused, onEditorMount };
}
