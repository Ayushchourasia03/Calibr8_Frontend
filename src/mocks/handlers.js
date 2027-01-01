/**
 * In-browser mock API. Used when VITE_USE_MOCKS=true so the UI can be built
 * before the backend exists (Roadmap: "the frontend builds against mocks").
 * State lives in memory; the session lives in localStorage so refresh keeps you signed in.
 */
import * as D from './data';
import { ApiError } from '@/api/client';
import { scoreFor } from '@/lib/scoring';
import { sleep, storage } from '@/lib/utils';

const state = {
  me: structuredClone(D.me),
  topics: structuredClone(D.topics),
  attempts: {},
  nextAttempt: 1,
};

function session() {
  return storage.get('mock-session', { signedIn: true, onboarded: true });
}
function setSession(s) {
  storage.set('mock-session', { ...session(), ...s });
}
function requireAuth() {
  if (!session().signedIn) throw new ApiError({ status: 401, code: 'unauthenticated', message: 'Please sign in.' });
}

const routes = [
  ['GET', /^\/me$/, () => (session().signedIn ? { ...state.me, onboarded: session().onboarded } : null)],
  ['PATCH', /^\/me$/, (_, body) => Object.assign(state.me, body)],
  ['POST', /^\/auth\/code$/, (_, { email }) => {
    if (!/^\S+@\S+\.\S+$/.test(email ?? '')) throw new ApiError({ status: 422, code: 'invalid_email', message: 'Enter a full email address.' });
    return { sent: true, expiresIn: 600 };
  }],
  ['POST', /^\/auth\/verify$/, (_, { code }) => {
    if (!/^\d{6}$/.test(code ?? '')) throw new ApiError({ status: 422, code: 'invalid_code', message: 'That code is not right. Check the email and try again.' });
    setSession({ signedIn: true });
    return { ok: true, onboarded: session().onboarded };
  }],
  ['POST', /^\/auth\/(login|register)$/, () => (setSession({ signedIn: true }), { ok: true, onboarded: session().onboarded })],
  ['POST', /^\/auth\/logout$/, () => (setSession({ signedIn: false, onboarded: false }), null)],
  ['POST', /^\/onboarding$/, (_, { levels }) => {
    for (const t of state.topics) if (levels?.[t.slug]) t.level = levels[t.slug];
    setSession({ onboarded: true });
    return { ok: true, firstProblemId: 'twin-ledger-sum' };
  }],
  ['GET', /^\/topics$/, () => state.topics],
  ['PATCH', /^\/topics\/([\w-]+)\/level$/, ([slug], { level }) => {
    const t = state.topics.find((x) => x.slug === slug);
    if (t) t.level = level;
    return t;
  }],
  ['GET', /^\/daily$/, () => D.daily],
  ['GET', /^\/revision$/, () => D.revision],
  ['GET', /^\/problems$/, (_, __, q) => {
    const search = (q.get('q') ?? '').toLowerCase();
    const diff = q.get('difficulty');
    const status = q.get('status');
    const topic = q.get('topic');
    let items = D.problems.filter(
      (p) =>
        (!search || p.title.toLowerCase().includes(search) || p.topic.toLowerCase().includes(search)) &&
        (!diff || p.difficulty === diff) &&
        (!status || p.status === status) &&
        (!topic || p.topic === topic) &&
        !(q.get('hideSolved') === 'true' && p.status === 'solved'),
    );
    const sort = q.get('sort');
    if (sort === 'acceptance') items = [...items].sort((a, b) => b.acceptance - a.acceptance);
    if (sort === 'points') items = [...items].sort((a, b) => b.points - a.points);
    return {
      items,
      total: items.length,
    };
  }],
  ['GET', /^\/problems\/([\w-]+)$/, ([id]) => {
    const base = D.problems.find((p) => p.id === id);
    if (!base) throw new ApiError({ status: 404, code: 'not_found', message: 'Problem not found.' });
    const detail = id === D.problemDetail.id ? D.problemDetail : { ...D.problemDetail, ...base, attempts: [], bestScore: 0, basePoints: base.points };
    return session().signedIn ? detail : { ...detail, attempts: [], bestScore: 0 };
  }],
  ['GET', /^\/sql\/([\w-]+)$/, () => D.sqlProblem],
  ['POST', /^\/problems\/([\w-]+)\/reports$/, () => ({ ok: true })],
  ['PATCH', /^\/problems\/([\w-]+)\/note$/, () => ({ ok: true })],
  ['POST', /^\/attempts$/, (_, { problemId, mode }) => {
    const id = `att_${state.nextAttempt++}`;
    state.attempts[id] = { id, problemId, mode, hints: 0, state: mode === 'strict' ? 'OPENED' : 'ACTIVE', variantSeed: 'v-' + id };
    return state.attempts[id];
  }],
  ['POST', /^\/attempts\/([\w-]+)\/hints$/, ([id], { level }) => {
    const a = state.attempts[id];
    if (a?.mode === 'strict') throw new ApiError({ status: 403, code: 'strict_no_hints', message: 'Hints are not available in strict mode.' });
    if (a) a.hints = Math.max(a.hints, level);
    return D.problemDetail.hints[level - 1];
  }],
  ['PATCH', /^\/attempts\/([\w-]+)\/draft$/, () => ({ savedAt: new Date().toISOString() })],
  ['POST', /^\/attempts\/([\w-]+)\/run$/, () => ({ status: 'ok', output: '3', expected: '3', passed: true, timeMs: 18 })],
  ['POST', /^\/submissions$/, (_, { attemptId }) => {
    const a = state.attempts[attemptId] ?? { mode: 'relaxed', hints: 0 };
    const tier = a.mode === 'strict' ? 3 : 2;
    return {
      id: `sub_${attemptId}`,
      verdict: tier === 3 ? 'accepted' : 'partial',
      tier,
      failure: tier < 3 ? { kind: 'Time limit exceeded', tier: tier + 1, test: 14, of: 30 } : null,
      firstFailingCase: a.mode === 'strict' || tier === 3 ? null : 'readings = [9, 1, 9, 1, …] (n = 100,000), k = 3',
      points: scoreFor({ difficulty: 'medium', tierReached: tier, mode: a.mode, hintsUsed: a.hints }),
      integrity: a.mode === 'strict' ? 'pending' : null,
    };
  }],
  ['GET', /^\/submissions\/([\w-]+)$/, ([id]) => ({ id, verdict: 'accepted', tier: 3, points: 37.5, previousBest: 16, mode: 'strict', integrity: 'clear', timings: ['0.04 s', '0.31 s', '0.92 s'], tests: [12, 10, 8], coins: 15, ratingDelta: 14, verified: true })],
  ['POST', /^\/attempts\/([\w-]+)\/reflection$/, () => ({ ok: true, ideasLearned: state.me.ideasLearned + 1 })],
  ['POST', /^\/attempts\/([\w-]+)\/complexity$/, () => ({ bonus: 3 })],
  ['POST', /^\/attempts\/([\w-]+)\/unlock$/, () => {
    if (state.me.coins < 250) throw new ApiError({ status: 402, code: 'insufficient_coins', message: 'Not enough coins to unlock.' });
    state.me.coins -= 250;
    return { unlocked: true, coins: state.me.coins };
  }],
  ['POST', /^\/attempts\/([\w-]+)\/quick-check$/, () => ({ passed: true, released: 12.5 })],
  ['POST', /^\/attempts\/([\w-]+)\/heartbeat$/, () => ({ ok: true, serverTime: Date.now() })],
  ['POST', /^\/dry-runs$/, () => D.dryRunTrace],
  ['GET', /^\/practice$/, () => D.practiceSet],
  ['GET', /^\/library$/, () => ({ areas: D.areas, topics: state.topics, explorer: { done: 3, of: 12 } })],
  ['GET', /^\/algorithms$/, () => D.algorithms],
  ['GET', /^\/algorithms\/([\w-]+)$/, () => D.algorithmDetail],
  ['GET', /^\/videos\/([\w-]+)$/, () => D.video],
  ['POST', /^\/videos\/([\w-]+)\/progress$/, (_, { segments }) => ({ segments })],
  ['POST', /^\/videos\/([\w-]+)\/check$/, (_, { answers }) => {
    const passed = D.video.check.every((q) => answers[q.id] === q.answer);
    return { passed, retryInSeconds: passed ? 0 : 60 };
  }],
  ['GET', /^\/tracks$/, () => D.tracks],
  ['GET', /^\/tracks\/([\w-]+)$/, ([id]) => ({ ...D.tracks.find((t) => t.id === id), ...D.trackDetail })],
  ['GET', /^\/tracks\/([\w-]+)\/assessment$/, () => D.assessment],
  ['POST', /^\/tracks\/([\w-]+)\/assessment$/, () => ({
    score: 0.74, readinessDelta: 0.04, coins: 60,
    sections: [['Quantitative', '16 / 20', '23 min'], ['Logical', '11 / 15', '19 min'], ['Verbal', '9 / 15', '14 min'], ['Coding', 'Tier 3 · Tier 2', '27 min']],
  })],
  ['GET', /^\/leaderboards$/, (_, __, q) => {
    const scope = q.get('scope') ?? 'college';
    const strictOnly = q.get('strictOnly') === 'true';
    const points = (p) => (strictOnly ? Math.round(p[3] * p[5]) : p[3]);
    const rows = [...D.people].sort((a, b) => points(b) - points(a)).map(([name, initials, rating, score, streak, strict], i) => ({ rank: i + 1, name, initials, rating, score: strictOnly ? Math.round(score * strict) : score, streak, strict }));
    const meRank = D.myRanks[scope];
    const around = [
      ...D.neighbours.slice(0, 1).map(([name, initials, rating, score, streak, strict]) => ({ rank: meRank - 1, name, initials, rating, score, streak, strict })),
      { rank: meRank, name: state.me.name, initials: state.me.initials, rating: state.me.rating, score: state.me.score, streak: state.me.streak, strict: state.me.strictShare, me: true },
      ...D.neighbours.slice(1).map(([name, initials, rating, score, streak, strict]) => ({ rank: meRank + 1, name, initials, rating, score, streak, strict })),
    ];
    if (!session().signedIn) return { scope, rows, around: [], me: null, college: null, seasonEndsInDays: 12 };
    return { scope, rows, around, me: { rank: meRank }, college: state.me.college, seasonEndsInDays: 12 };
  }],
  ['GET', /^\/profiles\/([\w-]+)$/, () => ({
    ...state.me,
    topics: state.topics,
    ratingHistory: D.ratingHistory,
    heatmap: heatmap(),
    badges: D.badges,
  })],
  ['POST', /^\/colleges\/verify$/, () => ({ sent: true })],
  ['GET', /^\/store$/, () => (session().signedIn ? { ...D.store, coins: state.me.coins, score: state.me.score, freeDryRuns: state.me.freeDryRuns } : { ...D.store, coins: 0, score: 0, freeDryRuns: 0 })],
  ['POST', /^\/store\/purchases$/, (_, { itemId }) => {
    const all = [...D.store.themes, ...D.store.editorLooks, ...D.store.avatars, ...D.store.dryRuns];
    const item = all.find((x) => x.id === itemId);
    if (!item) throw new ApiError({ status: 404, code: 'not_found', message: 'Item not found.' });
    if (state.me.coins < item.coins) throw new ApiError({ status: 402, code: 'insufficient_coins', message: `You need ${item.coins - state.me.coins} more coins.` });
    state.me.coins -= item.coins;
    return { ok: true, coins: state.me.coins };
  }],
  ['POST', /^\/payments\/orders$/, () => ({ id: 'ord_1', status: 'created', testMode: true })],
  ['GET', /^\/payments\/orders\/([\w-]+)$/, () => ({ id: 'ord_1', status: 'paid', coins: 1320 })],
];

function heatmap() {
  let seed = 8;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: 52 * 7 }, (_, i) => {
    const w = Math.floor(i / 7);
    const base = w < 30 ? 0 : w < 40 ? 1 : 2;
    return rnd() > 0.18 ? Math.max(0, Math.min(4, base + [-1, 0, 0, 1, 1, 2][Math.floor(rnd() * 6)])) : 0;
  });
}

/** Reads anyone can make without an account (browsing pages). */
const PUBLIC_GET = /^\/(topics|practice|sql\/[\w-]+|problems(\/[\w-]+)?|library|algorithms(\/[\w-]+)?|videos\/[\w-]+|tracks(\/[\w-]+)?|leaderboards|store|profiles\/(?!me$)[\w-]+)$/;

export async function handle(method, url, body = {}) {
  await sleep(120 + Math.random() * 180);
  const [path, qs = ''] = url.split('?');
  const q = new URLSearchParams(qs);
  for (const [m, re, fn] of routes) {
    const match = m === method && path.match(re);
    if (match) {
      if (!/^\/(auth|me)/.test(path) && !(method === 'GET' && PUBLIC_GET.test(path))) requireAuth();
      return structuredClone(fn(match.slice(1), body ?? {}, q) ?? null);
    }
  }
  throw new ApiError({ status: 404, code: 'not_found', message: `No mock for ${method} ${path}` });
}

/**
 * Preview content for features the backend does not serve yet (videos, tracks, algorithms,
 * dry run, revision…). Used by the real API layer; no session check, no artificial delay.
 */
export async function demo(method, url, body = {}) {
  const [path, qs = ''] = url.split('?');
  const q = new URLSearchParams(qs);
  for (const [m, re, fn] of routes) {
    const match = m === method && path.match(re);
    if (match) return structuredClone(fn(match.slice(1), body ?? {}, q) ?? null);
  }
  throw new ApiError({ status: 404, code: 'not_found', message: `No preview content for ${method} ${path}` });
}

