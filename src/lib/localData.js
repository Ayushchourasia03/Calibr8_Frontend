/**
 * What you write while solving, kept on this device per signed-in user so it is instant and works
 * offline. src/api/sync.js copies notes, drafts, lessons, consent and study plan ticks to the account.
 */
import { storage } from '@/lib/utils';

const scope = () => storage.get('local-user', 'guest');
export const localUser = () => scope();

let listener = () => {};
/** sync.js hears about every change through this (kind, id). */
export const onLocalChange = (fn) => { listener = fn; };

const key = (kind, id) => `${kind}.${scope()}.${id}`;
/** Values that follow the account: reading and writing one by kind and id. Writing null removes it. */
export const readLocal = (kind, id) => storage.get(key(kind, id), null);
export function writeLocal(kind, id, value) {
  if (value === null) storage.remove(key(kind, id));
  else storage.set(key(kind, id), value);
}
const save = (kind, id, value) => {
  writeLocal(kind, id, value);
  listener(kind, id);
};
/** Everything of one kind stored for the signed-in user: { [id]: value }. */
export const allLocal = (kind) => {
  const prefix = `${kind}.${scope()}.`;
  return Object.fromEntries(storage.keys(prefix).map((k) => [k.slice(prefix.length), storage.get(k)]));
};

/** Says that stored values were replaced from outside the open page (another device, another user). */
export const announce = (changed = []) => window.dispatchEvent(new CustomEvent('calibr8:local-data', { detail: { changed } }));

const PREP = 'prep';
const GUEST_PREP = 'prep.done';

export function setLocalUser(id) {
  const next = id ?? 'guest';
  if (next === scope()) return;
  storage.set('local-user', next);
  announce();
}

/**
 * Work done before signing in moves to the account that signs in, so nobody loses it at the door.
 * Code replaces an older draft of the same problem: it is the code they were just typing.
 */
export function adoptGuestWork(userId) {
  if (!userId) return;
  setLocalUser(userId);
  const from = 'draft.guest.';
  for (const k of storage.keys(from)) {
    const code = storage.get(k);
    if (typeof code === 'string') save('draft', k.slice(from.length), code);
    storage.remove(k);
  }
  adoptGuestPrep();
}

export function adoptGuestPrep() {
  const ticks = storage.get(GUEST_PREP, []);
  if (scope() === 'guest' || !ticks.length) return;
  storage.remove(GUEST_PREP);
  prepDone.set([...new Set([...prepDone.get(), ...ticks])]);
  announce([`${PREP}|done`]);
}

export const notes = {
  get: (problemId) => readLocal('note', problemId) ?? '',
  set: (problemId, text) => save('note', problemId, text),
};

export const drafts = {
  get: (problemId, lang) => readLocal('draft', `${problemId}.${lang}`),
  set: (problemId, lang, code) => save('draft', `${problemId}.${lang}`, code),
  clear: (problemId, lang) => save('draft', `${problemId}.${lang}`, null),
};

/** An assessment in progress: start time, answers, flags and the open question. */
export const assessments = {
  get: (trackId) => readLocal('assessment', trackId),
  set: (trackId, state) => writeLocal('assessment', trackId, state),
  clear: (trackId) => writeLocal('assessment', trackId, null),
};

/** Study lessons whose quick check was answered fully right. */
export const lessons = {
  passed: (slug) => readLocal('lesson', slug) ?? false,
  pass: (slug) => save('lesson', slug, true),
};

/** Roadmap topics whose lesson check was answered fully right. */
export const topicLessons = {
  done: (slug) => lessons.passed(`topic-${slug}`),
  finish: (slug) => lessons.pass(`topic-${slug}`),
};

/** Lessons of the system design course whose check was answered fully right. */
export const designLessons = {
  done: (slug) => lessons.passed(`design-${slug}`),
  finish: (slug) => lessons.pass(`design-${slug}`),
  /** Questions of its check answered right so far (indexes), so a half-finished check can go on later. */
  answers: (slug) => readLocal('lesson', `answers-design-${slug}`) ?? [],
  answer: (slug, i) => save('lesson', `answers-design-${slug}`, [...new Set([...designLessons.answers(slug), i])].sort()),
};

/** The lesson last opened in each subject, so a subject opens where reading stopped. Kept on this device. */
export const lastLesson = {
  get: (subject) => readLocal('lesson-last', subject),
  set: (subject, slug) => writeLocal('lesson-last', subject, slug),
};

/** When this person accepted the strict-mode rules. */
export const strictConsent = {
  get: () => readLocal('strict-consent', 'at'),
  set: (at) => save('strict-consent', 'at', at),
};

/** Ticked study plan items. Guests have their own list, which moves to the account on sign-in. */
export const prepDone = {
  get: () => (scope() === 'guest' ? storage.get(GUEST_PREP, []) : readLocal(PREP, 'done') ?? []),
  set: (ids) => (scope() === 'guest' ? storage.set(GUEST_PREP, ids) : save(PREP, 'done', ids)),
};

/** Submissions and notes on this device, for the Revise page. */
export function deviceHistory() {
  const text = {};
  for (const [id, note] of Object.entries(allLocal('note'))) {
    const problemId = id.replace(/^idea\./, '');
    text[problemId] = [text[problemId], note].filter(Boolean).join('\n');
  }
  return { attempts: allLocal('attempts'), notes: text };
}

export const attemptLog = {
  list: (problemId) => readLocal('attempts', problemId) ?? [],
  add(problemId, entry) {
    const list = [{ ...entry, at: new Date().toISOString() }, ...attemptLog.list(problemId)].slice(0, 20);
    writeLocal('attempts', problemId, list);
    return list;
  },
};

/** The study planner's choices (subjects, hours per weekday, goal date). */
export const studyPlan = {
  get: () => storage.get(key('study-plan', 'current'), null),
  set: (plan) => storage.set(key('study-plan', 'current'), plan),
};
