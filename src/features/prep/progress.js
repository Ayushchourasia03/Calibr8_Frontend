/*
 * Prep Hub progress, kept in this browser (works for guests; can move to the backend later).
 * One set of done keys for everything: question keys are shared across plans, so a question
 * ticked in Top 100 is also ticked in Top 200 and in every company sprint that includes it.
 */
import { useCallback, useSyncExternalStore } from 'react';
import { storage } from '@/lib/utils';

const KEY = 'prep.done';
const listeners = new Set();
let done = new Set(storage.get(KEY, []));

function commit(next) {
  done = next;
  storage.set(KEY, [...done]);
  listeners.forEach((l) => l());
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function usePrepProgress() {
  const snapshot = useSyncExternalStore(subscribe, () => done);
  const toggle = useCallback((key) => {
    const next = new Set(done);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    commit(next);
  }, []);
  const reset = useCallback((keys) => {
    const next = new Set(done);
    keys.forEach((k) => next.delete(k));
    commit(next);
  }, []);
  return { done: snapshot, toggle, reset };
}
