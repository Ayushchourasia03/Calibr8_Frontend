/**
 * Things the backend does not store yet, kept on this device per signed-in user:
 * problem notes, editor drafts and the list of your submissions for each problem.
 */
import { storage } from '@/lib/utils';

const scope = () => storage.get('local-user', 'guest');
export const setLocalUser = (id) => storage.set('local-user', id ?? 'guest');

const key = (kind, id) => `${kind}.${scope()}.${id}`;

export const notes = {
  get: (problemId) => storage.get(key('note', problemId), ''),
  set: (problemId, text) => storage.set(key('note', problemId), text),
};

export const drafts = {
  get: (problemId, lang) => storage.get(key('draft', `${problemId}.${lang}`), null),
  set: (problemId, lang, code) => storage.set(key('draft', `${problemId}.${lang}`), code),
};

/** Strict-mode rules accepted on this device (the backend has no field for it yet). */
export const strictConsent = {
  get: () => storage.get(key('strict-consent', 'at'), null),
  set: (at) => storage.set(key('strict-consent', 'at'), at),
};

export const attemptLog = {
  list: (problemId) => storage.get(key('attempts', problemId), []),
  add(problemId, entry) {
    const list = [{ ...entry, at: new Date().toISOString() }, ...attemptLog.list(problemId)].slice(0, 20);
    storage.set(key('attempts', problemId), list);
    return list;
  },
};

/** The study planner's choices (subjects, hours per weekday, goal date). */
export const studyPlan = {
  get: () => storage.get(key('study-plan', 'current'), null),
  set: (plan) => storage.set(key('study-plan', 'current'), plan),
};
