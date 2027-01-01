import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useMe } from '@/api/hooks';
import { signInPath } from '@/lib/auth';

export { SITE_TITLE, usePageTitle } from './usePageTitle';

export function useMediaQuery(query) {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}

export function usePageVisibility() {
  return useSyncExternalStore(
    (cb) => {
      document.addEventListener('visibilitychange', cb);
      return () => document.removeEventListener('visibilitychange', cb);
    },
    () => document.visibilityState === 'visible',
    () => true,
  );
}

/** Fullscreen state plus enter/exit. enter() must be called from a user gesture. */
export function useFullscreen() {
  const [active, setActive] = useState(() => !!document.fullscreenElement);
  useEffect(() => {
    const on = () => setActive(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const enter = useCallback(async (el = document.documentElement) => {
    try {
      await el.requestFullscreen?.({ navigationUI: 'hide' });
      return true;
    } catch {
      return false;
    }
  }, []);
  const exit = useCallback(() => document.fullscreenElement && document.exitFullscreen?.(), []);
  return { active, enter, exit, supported: !!document.documentElement.requestFullscreen };
}

/** Runs handler(changed) when stored notes, drafts or ticks were replaced from outside this page; changed holds 'kind|id' names. */
export function useLocalDataChange(handler) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const on = (e) => ref.current(e.detail.changed);
    window.addEventListener('calibr8:local-data', on);
    return () => window.removeEventListener('calibr8:local-data', on);
  }, []);
}

/** useHotkey('mod+enter', handler). mod = Ctrl on Windows/Linux, Cmd on macOS. */
export function useHotkey(combo, handler, { enabled = true, allowInInputs = false } = {}) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!enabled) return;
    const parts = combo.toLowerCase().split('+');
    const key = parts.pop();
    const onKey = (e) => {
      const t = e.target;
      if (!allowInInputs && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName) || t.closest?.('.monaco-editor'))) return;
      const mod = e.ctrlKey || e.metaKey;
      if (parts.includes('mod') !== mod) return;
      if (parts.includes('alt') !== e.altKey) return;
      if (parts.includes('shift') !== e.shiftKey) return;
      if (e.key.toLowerCase() !== key) return;
      e.preventDefault();
      ref.current(e);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [combo, enabled, allowInInputs]);
}

export function useInterval(fn, ms) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (ms == null) return;
    const id = setInterval(() => ref.current(), ms);
    return () => clearInterval(id);
  }, [ms]);
}

/** Seconds elapsed since mount (or since `start`). */
export function useElapsed(start) {
  const [now, setNow] = useState(() => Date.now());
  const t0 = useRef(start ?? Date.now());
  useInterval(() => setNow(Date.now()), 1000);
  return Math.floor((now - t0.current) / 1000);
}

export function useCountdown(seconds) {
  const elapsed = useElapsed();
  return Math.max(0, seconds - elapsed);
}

/**
 * Wrap an action that needs an account. Guests are sent to sign in and come back here
 * afterwards; signed-in users run the action as normal.
 *   const gate = useSignInGate();
 *   <Button onClick={gate(start)}>Start</Button>
 */
export function useSignInGate({ onGuest } = {}) {
  const { data: me, refetch } = useMe();
  const navigate = useNavigate();
  const loc = useLocation();
  const guest = useRef(onGuest);
  useEffect(() => {
    guest.current = onGuest;
  });
  return useCallback(
    (fn) =>
      async (...args) => {
        // still asking the server who this is: wait for the answer, never guess "guest"
        const who = me === undefined ? (await refetch()).data : me;
        if (who) return fn(...args);
        if (who === null) (guest.current ?? (() => navigate(signInPath(loc))))();
        return undefined; // the server did not answer: stay put, the page shows the error
      },
    [me, refetch, navigate, loc],
  );
}

/**
 * Sticky side column that may be taller than the window. It travels with the page until its last row
 * is in view, then holds there; scrolling back up brings its top back. Returns a ref for the column.
 */
export function useFollowScroll({ top = 94, bottom = 20 } = {}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let lastY = window.scrollY;
    let offset = top;
    const place = () => {
      const min = Math.min(top, window.innerHeight - el.offsetHeight - bottom);
      const y = window.scrollY;
      offset = Math.max(min, Math.min(top, offset - (y - lastY)));
      lastY = y;
      el.style.top = `${offset}px`;
    };
    place();
    const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    size?.observe(el);
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    return () => {
      size?.disconnect();
      window.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
    };
  }, [top, bottom]);
  return ref;
}
