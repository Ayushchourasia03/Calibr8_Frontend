/**
 * Keeps notes, drafts, finished lessons, strict consent and study plan ticks the same on every
 * device of an account. The page always works from this device's copy; changes wait in an outbox
 * until the server has them, so nothing is lost offline or on a backend without this feature.
 * For each item the newest change wins. Study plan ticks are merged instead, so ticking on a phone
 * and a laptop keeps both.
 */
import { useSyncExternalStore } from 'react';
import { api, USE_MOCKS } from './client';
import { adoptGuestPrep, allLocal, announce, localUser, onLocalChange, readLocal, writeLocal } from '@/lib/localData';
import { hasSession } from '@/lib/session';
import { storage } from '@/lib/utils';

const KINDS = ['note', 'draft', 'lesson', 'strict-consent', 'prep'];
const SAVE_AFTER_MS = 2500;
const PULL_EVERY_MS = 60_000;
const MAX_ITEMS = 50;
const MAX_CHARS = 300_000; // well under the server's 1 MB request limit

const outboxKey = () => `sync-outbox.${localUser()}`;
const cursorKey = () => `sync-cursor.${localUser()}`;
const prepBaseKey = () => `sync-prep.${localUser()}`;
const outbox = () => storage.get(outboxKey(), {});
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let on = false; // the server has confirmed it stores this for us
const watchers = new Set();
const setOn = (next) => {
  if (on === next) return;
  on = next;
  watchers.forEach((w) => w());
};
/** True once changes are really being saved to the account, for the "Saved" texts. */
export const useSynced = () => useSyncExternalStore((w) => (watchers.add(w), () => watchers.delete(w)), () => on);

let timer = null;
function mark(kind, id, at = new Date().toISOString()) {
  storage.set(outboxKey(), { ...outbox(), [`${kind}|${id}`]: at });
  clearTimeout(timer);
  timer = setTimeout(() => void sync(), SAVE_AFTER_MS);
}
function unmark(name, sentAt) {
  const box = outbox();
  if (sentAt && box[name] !== sentAt) return; // changed again while it was being sent
  delete box[name];
  storage.set(outboxKey(), box);
}
const split = (name) => {
  const i = name.indexOf('|');
  return [name.slice(0, i), name.slice(i + 1)];
};

/** What the server has plus what was ticked, minus what was unticked, here since we last agreed. */
export function mergeTicks(remote, local, base) {
  const was = new Set(base);
  const is = new Set(local);
  return [...new Set([...remote.filter((k) => is.has(k) || !was.has(k)), ...local.filter((k) => !was.has(k))])].sort();
}

function applyPrep(remote) {
  const local = readLocal('prep', 'done') ?? [];
  const merged = mergeTicks(remote, local, storage.get(prepBaseKey(), []));
  storage.set(prepBaseKey(), remote);
  writeLocal('prep', 'done', merged);
  if (same(merged, [...remote].sort())) unmark('prep|done');
  else mark('prep', 'done');
  return !same(merged, [...local].sort());
}

/** Takes one item from the server. Returns true when this device's copy changed. */
function apply({ kind, key, value, changedAt }, firstSync) {
  if (!KINDS.includes(kind)) return false;
  if (kind === 'prep') return applyPrep(Array.isArray(value) ? value : []);
  const waiting = outbox()[`${kind}|${key}`];
  if (waiting && waiting > changedAt) return false;
  const local = readLocal(kind, key);
  if (same(local, value)) return false;
  if (firstSync && local !== null && !waiting) {
    // Written here before notes and code were kept on the account, so we can't tell which is newer.
    if (kind === 'draft') return false; // the next edit decides
    if (kind === 'note' && local && value && !value.includes(local)) {
      writeLocal(kind, key, `${value}\n\n${local}`);
      mark(kind, key);
      return true;
    }
  }
  writeLocal(kind, key, value);
  unmark(`${kind}|${key}`);
  return true;
}

async function pull() {
  let since = storage.get(cursorKey());
  const firstSync = since === null;
  const user = localUser();
  const changed = [];
  const seen = new Set();
  for (let more = true; more;) {
    const page = await api.get('/users/me/data', { query: { since: since ?? '0' } });
    if (localUser() !== user) return;
    for (const item of page.items) {
      seen.add(`${item.kind}|${item.key}`);
      if (apply(item, firstSync)) changed.push(`${item.kind}|${item.key}`);
    }
    since = page.nextCursor;
    more = page.hasMore;
  }
  if (firstSync) {
    for (const kind of KINDS) {
      for (const id of Object.keys(allLocal(kind))) if (!seen.has(`${kind}|${id}`) && !outbox()[`${kind}|${id}`]) mark(kind, id);
    }
  }
  storage.set(cursorKey(), since);
  if (changed.length) announce(changed);
}

// The account is at its storage limit (409 DATA_LIMIT_REACHED): until then,
// only deletions are sent, so the account can free space; new content waits
// in the outbox instead of blocking every other change.
const FULL_RETRY_MS = 5 * 60_000;
let fullUntil = 0;
const isDeletion = (item) => item.value === null || item.value === undefined;

async function send(batch) {
  try {
    await api.put('/users/me/data', { items: batch.map(({ name: _name, ...item }) => item) });
  } catch (err) {
    if (err.status === 409 && err.code === 'DATA_LIMIT_REACHED') {
      if (batch.length > 1) for (const item of batch) await send([item]);
      else fullUntil = Date.now() + FULL_RETRY_MS; // keep it in the outbox for later
      return;
    }
    if (err.status !== 400 && err.status !== 413) throw err;
    // one item is refused (too long, for example): send the others, and keep that one on this device
    if (batch.length > 1) for (const item of batch) await send([item]);
    else unmark(batch[0].name, batch[0].changedAt);
    return;
  }
  if (batch.some(isDeletion)) fullUntil = 0; // space was freed: try the rest again
  for (const item of batch) {
    unmark(item.name, item.changedAt);
    if (item.kind === 'prep') storage.set(prepBaseKey(), item.value ?? []);
  }
}

async function push() {
  const user = localUser();
  let batch = [];
  let size = 0;
  const batches = [batch];
  const items = Object.entries(outbox()).map(([name, changedAt]) => {
    const [kind, key] = split(name);
    return { name, kind, key, value: readLocal(kind, key), changedAt };
  });
  // Deletions first: they never need space and can free it for the rest.
  const full = Date.now() < fullUntil;
  const ordered = [...items.filter(isDeletion), ...(full ? [] : items.filter((i) => !isDeletion(i)))];
  for (const item of ordered) {
    const length = JSON.stringify(item.value).length;
    if (batch.length && (batch.length === MAX_ITEMS || size + length > MAX_CHARS)) {
      batches.push((batch = []));
      size = 0;
    }
    batch.push(item);
    size += length;
  }
  for (const b of batches) {
    if (localUser() !== user) return;
    if (b.length) await send(b);
  }
}

let running = null;
let pulledAt = 0;
let pulledFor = null;
let unavailable = false;

async function round(forcePull) {
  const user = localUser();
  if (pulledFor !== user) setOn(false);
  try {
    // ticks are merged, so read the latest before sending ours
    if (forcePull || pulledFor !== user || Date.now() - pulledAt > PULL_EVERY_MS || outbox()['prep|done']) {
      await pull();
      pulledAt = Date.now();
      pulledFor = user;
    }
    await push();
    if (localUser() === user) setOn(true);
  } catch (err) {
    setOn(false);
    // an older backend: stop asking until the next visit; everything stays in the outbox
    if (err.status === 404 || err.code === 'FEATURE_UNAVAILABLE') unavailable = true;
  }
}

/** One round at a time, across tabs too. A call during a round runs another one after it. */
export function sync({ pull: forcePull = false } = {}) {
  if (USE_MOCKS || unavailable || !hasSession() || localUser() === 'guest') return Promise.resolve();
  const run = () => (navigator.locks?.request ? navigator.locks.request('calibr8-sync', () => round(forcePull)) : round(forcePull));
  running = (running ?? Promise.resolve()).then(run);
  return running;
}

/** Called once the signed-in user is known. */
export function startSync() {
  if (USE_MOCKS) return;
  adoptGuestPrep();
  if (pulledFor !== localUser()) void sync();
}

onLocalChange((kind, id) => { if (localUser() !== 'guest') mark(kind, id); });
if (!USE_MOCKS) {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' ? Object.keys(outbox()).length : Date.now() - pulledAt > PULL_EVERY_MS) void sync();
  });
  window.addEventListener('online', () => void sync());
}
