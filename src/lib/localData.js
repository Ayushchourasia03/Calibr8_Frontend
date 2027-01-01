/**
 * Things the backend does not store yet, kept on this device per signed-in user:
 * problem notes, editor drafts and the list of your submissions for each problem.
 */
import { storage } from '@/lib/utils';

const scope = () => storage.get('local-user', 'guest');
export const setLocalUser = (id) => storage.set('local-user', id ?? 'guest');

/**
 * Code written before signing in moves to the account that signs in, so nobody loses it at the door.
 * It replaces an older draft of the same problem: it is the code they were just typing.
 */
export function adoptGuestDrafts(userId) {
  if (!userId) return;
  const from = 'draft.guest.';
  for (const k of storage.keys(from)) {
    const code = storage.get(k);
    if (typeof code === 'string') storage.set(`draft.${userId}.${k.slice(from.length)}`, code);
    storage.remove(k);
  }
}

const key = (kind, id) => `${kind}.${scope()}.${id}`;

export const notes = {
  get: (problemId) => storage.get(key('note', problemId), ''),
  set: (problemId, text) => storage.set(key('note', problemId), text),
};

export const drafts = {
  get: (problemId, lang) => storage.get(key('draft', `${problemId}.${lang}`), null),
  set: (problemId, lang, code) => storage.set(key('draft', `${problemId}.${lang}`), code),
  clear: (problemId, lang) => storage.remove(key('draft', `${problemId}.${lang}`)),
};

/** An assessment in progress: start time, answers, flags and the open question. */
export const assessments = {
  get: (trackId) => storage.get(key('assessment', trackId), null),
  set: (trackId, state) => storage.set(key('assessment', trackId), state),
  clear: (trackId) => storage.remove(key('assessment', trackId)),
};

/** Study lessons whose quick check was answered fully right, until the backend keeps lesson progress. */
export const lessons = {
  passed: (slug) => storage.get(key('lesson', slug), false),
  pass: (slug) => storage.set(key('lesson', slug), true),
};

/** Strict-mode rules accepted on this device (the backend has no field for it yet). */
export const strictConsent = {
  get: () => storage.get(key('strict-consent', 'at'), null),
  set: (at) => storage.set(key('strict-consent', 'at'), at),
};

/** Everything of one kind stored for the signed-in user: { [problemId]: value }. */
const all = (kind) => {
  const prefix = `${kind}.${scope()}.`;
  return Object.fromEntries(storage.keys(prefix).map((k) => [k.slice(prefix.length), storage.get(k)]));
};

/** Submissions and notes on this device, for the Revise page. */
export function deviceHistory() {
  const text = {};
  for (const [id, note] of Object.entries(all('note'))) {
    const problemId = id.replace(/^idea\./, '');
    text[problemId] = [text[problemId], note].filter(Boolean).join('\n');
  }
  return { attempts: all('attempts'), notes: text };
}

export const attemptLog = {
  list: (problemId) => storage.get(key('attempts', problemId), []),
  add(problemId, entry) {
    const list = [{ ...entry, at: new Date().toISOString() }, ...attemptLog.list(problemId)].slice(0, 20);
    storage.set(key('attempts', problemId), list);
    return list;
  },
};
