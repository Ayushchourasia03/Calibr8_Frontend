/**
 * Voice notes, kept in this browser (IndexedDB) per signed-in user and problem. Recordings are too big
 * for the account sync in src/api/sync.js, so they stay on the device they were made on.
 */
import { localUser } from './localData';

const DB = 'calibr8-audio';
const STORE = 'notes';
const CHANGED = 'calibr8:audio-notes';

const open = () => new Promise((resolve, reject) => {
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' }).createIndex('user', 'user');
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

/** Runs one request in its own transaction; resolves once the data is really written. */
async function run(mode, act) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = act(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
const changed = () => window.dispatchEvent(new Event(CHANGED));

/** Every recording of the signed-in user, newest first: { id, problemId, title, at, seconds, blob }. */
export const listAudio = async () => (await run('readonly', (s) => s.index('user').getAll(localUser()))).sort((a, b) => b.at - a.at);
export async function addAudio(note) {
  await run('readwrite', (s) => s.put(note));
  changed();
}
export async function removeAudio(id) {
  await run('readwrite', (s) => s.delete(id));
  changed();
}
/** Deletes all recordings of one user, when the account is deleted. */
export async function clearAudio(user) {
  for (const id of await run('readonly', (s) => s.index('user').getAllKeys(user))) await run('readwrite', (s) => s.delete(id));
  changed();
}
export function onAudioChange(fn) {
  window.addEventListener(CHANGED, fn);
  return () => window.removeEventListener(CHANGED, fn);
}
