/*
 * Prep Hub progress. Works for guests; once signed in it follows the account (src/api/sync.js).
 * One set of done keys for everything: question keys are shared across plans, so a question
 * ticked in Top 100 is also ticked in Top 200 and in every company sprint that includes it.
 */
import { useCallback, useSyncExternalStore } from 'react';
import { prepDone } from '@/lib/localData';

const listeners = new Set();
let done = new Set(prepDone.get());

function show(next) {
  done = next;
  listeners.forEach((l) => l());
}
function commit(next) {
  prepDone.set([...next]);
  show(next);
}
// another user signed in, or ticks arrived from another device
window.addEventListener('calibr8:local-data', () => show(new Set(prepDone.get())));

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
