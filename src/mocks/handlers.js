/**
 * In-browser mock API. Used when VITE_USE_MOCKS=true so the UI can be built
 * before the backend exists (Roadmap: "the frontend builds against mocks").
 * State lives in memory; the session lives in localStorage so refresh keeps you signed in.
 */
import * as D from './data';
import { routes as previewRoutes } from '@/preview';
import { ApiError } from '@/api/client';
import { APPROACH_PARTS } from '@/lib/approach';
import { scoreFor } from '@/lib/scoring';
import { sleep, storage } from '@/lib/utils';

const state = {
  me: structuredClone(D.me),
  topics: structuredClone(D.topics),
  attempts: {},
  reviews: {},
  nextAttempt: 1,
};

function session() {
  return storage.get('mock-session', null) ?? { signedIn: true, onboarded: true };
}
function setSession(s) {
  storage.set('mock-session', { ...session(), ...s });
}
function requireAuth() {
  if (!session().signedIn) throw new ApiError({ status: 401, code: 'unauthenticated', message: 'Please sign in.' });
}

/** Sample company marks: the same every time; the last question has none and every sixth is only a similar one. */
function companyMark(id) {
  const i = D.problems.findIndex((p) => p.id === id);
  const n = i < 0 || i === D.problems.length - 1 ? 0 : 1 + ((i * 7 + 4) % 5);
  const companies = Array.from({ length: n }, (_, k) => D.askingCompanies[(i * 3 + k * 2) % D.askingCompanies.length]).map(([slug, name]) => ({ slug, name }));
  return { companies, companyCount: n, companyMatch: n ? (i % 6 === 5 ? 'variant' : 'same') : null };
}
/** { google: { slug, name, problems: [id], topics: { Array: 2 } }, … } */
function askedBy() {
  const by = {};
  for (const p of D.problems) for (const c of companyMark(p.id).companies) {
    const co = (by[c.slug] ??= { ...c, problems: [], topics: {} });
    co.problems.push(p.id);
    co.topics[p.topic] = (co.topics[p.topic] ?? 0) + 1;
  }
  return by;
}

/** A short demo lesson with sections, as the real ones have. */
const lesson = (id, slug, name, about, points) => ({
  id, slug, name,
  content: `# ${name}\n\n## 1. What it is\n\n${about}\n\n## 2. What to remember\n\n${points.map((p) => `- ${p}`).join('\n')}\n\n## 3. In an interview\n\nSay what it is in one sentence, then give an example from a project you built.`,
  mcqs: [{ id: `${id}-m1`, question: `Which statement is about ${name}?`, options: [points[0].replaceAll('*', ''), 'None of these'], correctIndex: 0, explanation: about }],
});
const STUDY = {
  subject: { id: 'sub1', slug: 'dbms', name: 'Database Management Systems', description: 'Relational data, SQL, transactions, storage, and internals.', icon: '🗄️', order: 1, _count: { chapters: 4 } },
  topic: {
    id: 'st1', slug: 'acid', name: 'ACID properties',
    content: '## Why transactions\n\nA transaction groups changes so they all happen, or none do.\n\n- **Atomicity**: all or nothing\n- **Consistency**: rules always hold\n- **Isolation**: no half-finished work is visible\n- **Durability**: once saved, it stays saved',
    mcqs: [{ id: 'm1', question: 'Which property means “all or nothing”?', options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'], correctIndex: 0, explanation: 'Atomicity: every change in the transaction happens, or none does.' }],
  },
};
STUDY.chapters = [
  ['ch0', 'Relational Model', [lesson('st0', 'relational-model', 'Tables, keys and relations', 'Data lives in tables, and keys connect them.', ['A primary key names one row', 'A foreign key points to a row in another table'])]],
  ['ch1', 'Transactions', [STUDY.topic, lesson('st2', 'isolation-levels', 'Isolation levels', 'They decide what one transaction may see of another.', ['**Read committed** hides unfinished work', '**Serializable** behaves as if they ran one by one'])]],
  ['ch2', 'Indexes', [lesson('st3', 'b-tree-indexes', 'B-tree indexes', 'A sorted tree that finds a row without reading the table.', ['Fast reads, slightly slower writes', 'Put the most used column first'])]],
  ['ch3', 'Joins', [lesson('st4', 'joins', 'Inner and outer joins', 'They combine rows of two tables.', ['An inner join keeps matches only', 'A left join keeps every row on the left'])]],
].map(([id, name, topics], i) => ({ id, name, slug: id, order: i + 1, topics, _count: { topics: topics.length } }));
const studyTopic = (slug) => STUDY.chapters.flatMap((c) => c.topics).find((t) => t.slug === slug);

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
  ['GET', /^\/topics\/categories$/, () => [...new Set(D.problems.map((p) => p.topic))].map((name, i) => ({ id: `c${i}`, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, order: i, totalProblems: D.problems.filter((p) => p.topic === name).length }))],
  // study material: one small subject, enough to walk through every study page
  ['GET', /^\/study\/subjects$/, () => [STUDY.subject]],
  ['GET', /^\/study\/subjects\/([\w-]+)$/, () => ({ ...STUDY.subject, chapters: STUDY.chapters.map((c) => ({ ...c, topics: c.topics.map(({ id, slug, name }) => ({ id, slug, name })) })) })],
  ['GET', /^\/study\/topics\/([\w-]+)$/, ([slug]) => {
    const t = studyTopic(slug);
    if (!t) throw new ApiError({ status: 404, code: 'not_found', message: 'Lesson not found.' });
    const { topics: _topics, ...chapter } = STUDY.chapters.find((c) => c.topics.includes(t));
    return { ...t, chapter: { ...chapter, subject: STUDY.subject }, mcqs: t.mcqs.map(({ id, question, options }) => ({ id, question, options })) };
  }],
  ['POST', /^\/study\/topics\/([\w-]+)\/submit$/, ([slug], { answers }) => {
    const result = studyTopic(slug).mcqs.filter((m) => answers?.[m.id] != null).map((m) => ({ mcqId: m.id, correctIndex: m.correctIndex, isCorrect: answers[m.id] === m.correctIndex, explanation: m.explanation }));
    return { score: result.filter((r) => r.isCorrect).length, answered: result.length, result };
  }],
  ['GET', /^\/companies$/, () => Object.values(askedBy()).map(({ slug, name, problems }) => ({ slug, name, count: problems.length })).sort((a, b) => b.count - a.count)],
  ['GET', /^\/problems\/([\w-]+)\/companies$/, ([id]) => {
    const { companies, companyMatch } = companyMark(id);
    return { companies, top: companies, match: companyMatch, related: companies.length ? null : { topic: 'Array', difficulty: 'Easy', companies: D.askingCompanies.slice(0, 3).map(([slug, name]) => ({ slug, name })) } };
  }],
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
    const company = q.get('company') ? askedBy()[q.get('company')] ?? null : undefined;
    if (company !== undefined) items = items.filter((p) => company?.problems.includes(p.id)).map((p, i) => ({ ...p, askedOften: Math.max(5, 96 - i * 17) }));
    items = items.map((p) => ({ ...p, ...companyMark(p.id) }));
    const sort = q.get('sort');
    if (sort === 'acceptance') items = [...items].sort((a, b) => b.acceptance - a.acceptance);
    if (sort === 'points') items = [...items].sort((a, b) => b.points - a.points);
    const limit = Number(q.get('limit')) || items.length || 1;
    const page = Number(q.get('page')) || 1;
    return { items: items.slice((page - 1) * limit, page * limit), total: items.length, page, limit, totalPages: Math.max(1, Math.ceil(items.length / limit)), company: company && { slug: company.slug, name: company.name, problemCount: company.problems.length, topics: company.topics } };
  }],
  ['GET', /^\/problems\/([\w-]+)$/, ([id]) => {
    const base = D.problems.find((p) => p.id === id);
    if (!base) throw new ApiError({ status: 404, code: 'not_found', message: 'Problem not found.' });
    const detail = id === D.problemDetail.id ? D.problemDetail : { ...D.problemDetail, ...base, attempts: [], bestScore: 0, basePoints: base.points, topic: { slug: base.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: base.topic } };
    detail.samples ??= [{ input: '5 4\n4 8 5 1 7', output: '3' }, { input: '3 0\n2 2 2', output: '3' }];
    return session().signedIn ? detail : { ...detail, attempts: [], bestScore: 0 };
  }],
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
  ['POST', /^\/attempts\/([\w-]+)\/run$/, () => ({ verdict: 'Accepted', passed: true, passedCount: 2, totalCount: 2, cases: [
    { index: 0, input: '5 4\n4 8 5 1 7', expected: '3', actual: '3', passed: true, timeMs: 18 },
    { index: 1, input: '3 0\n2 2 2', expected: '3', actual: '3', passed: true, timeMs: 12 },
  ] })],
  ['POST', /^\/submissions$/, (_, { attemptId }) => {
    const a = state.attempts[attemptId] ?? { mode: 'relaxed', hints: 0 };
    const tier = a.mode === 'strict' ? 3 : 2;
    return {
      id: `sub_${attemptId}`,
      verdict: tier === 3 ? 'accepted' : 'partial',
      verdictLabel: tier === 3 ? 'Accepted' : 'Time limit exceeded',
      tier,
      mode: a.mode,
      passedCount: tier === 3 ? 30 : 22,
      totalCount: 30,
      failure: tier < 3 ? { kind: 'Time limit exceeded', tier: tier + 1, test: 14, of: 30 } : null,
      firstFailingCase: a.mode === 'strict' || tier === 3 ? null : 'readings = [9, 1, 9, 1, …] (n = 100,000), k = 3',
      points: scoreFor({ difficulty: 'medium', tierReached: tier, mode: a.mode, hintsUsed: a.hints }),
      integrity: a.mode === 'strict' ? 'clear' : null,
    };
  }],
  ['GET', /^\/submissions\/([\w-]+)$/, ([id]) => ({ id, verdict: 'accepted', verdictLabel: 'Accepted', passedCount: 30, totalCount: 30, tier: 3, points: 37.5, previousBest: 16, mode: 'strict', integrity: 'clear', timings: ['0.04 s', '0.31 s', '0.92 s'], tests: [12, 10, 8], coins: 15, ratingDelta: 14, verified: true })],
  ['GET', /^\/submissions\/([\w-]+)\/review$/, ([id]) => state.reviews[id] ?? null],
  // stands in for the AI: the score follows what the explanation mentions; an id with "held" plays likely AI code
  ['POST', /^\/submissions\/([\w-]+)\/review$/, async ([id], { approach }) => {
    await sleep(1600);
    const strict = id.includes('held') || Object.values(state.attempts).some((a) => `sub_${a.id}` === id && a.mode === 'strict');
    const parts = Object.fromEntries(APPROACH_PARTS.map((p) => [p.id, p.found(approach) ? 21 : 6]));
    const missing = APPROACH_PARTS.filter((p) => !p.found(approach)).map((p) => p.ask);
    const score = Object.values(parts).reduce((a, b) => a + b, 0);
    const ai = strict ? (id.includes('held') ? { score: 86, level: 'likely', reasons: ['Every line has a comment that repeats the code.', 'Helper functions that are never used.'] } : { score: 14, level: 'own', reasons: ['Short names and a leftover test print.'] }) : null;
    const tries = (state.reviews[id]?.tries ?? 0) + 1;
    const held = !!ai && ai.score >= 70 && score < 60;
    state.reviews[id] = { status: 'done', approach: { score, parts, matchesCode: true, feedback: missing.length ? 'The idea is there. Cover the points below to make it complete.' : 'Clear idea, the steps are in order, and the complexity has a reason.', missing }, ai, explanation: approach, held, verified: strict && !held, triesLeft: held ? Math.max(0, 3 - tries) : 0, tries };
    return state.reviews[id];
  }],
  ['POST', /^\/attempts\/([\w-]+)\/reflection$/, () => ({ ok: true, ideasLearned: state.me.ideasLearned + 1 })],
  ['POST', /^\/attempts\/([\w-]+)\/complexity$/, () => ({ bonus: 3 })],
  ['POST', /^\/attempts\/([\w-]+)\/unlock$/, () => {
    if (state.me.coins < 250) throw new ApiError({ status: 402, code: 'insufficient_coins', message: 'Not enough coins to unlock.' });
    state.me.coins -= 250;
    return { unlocked: true, coins: state.me.coins };
  }],
  ['POST', /^\/attempts\/([\w-]+)\/quick-check$/, () => ({ passed: true, released: 12.5 })],
  ['POST', /^\/attempts\/([\w-]+)\/heartbeat$/, () => ({ ok: true, serverTime: Date.now() })],
  ['POST', /^\/videos\/([\w-]+)\/progress$/, (_, { segments }) => ({ segments })],
  ...previewRoutes, // the same content real mode shows for features without a backend
  ['GET', /^\/leaderboards$/, (_, __, q) => {
    const scope = q.get('scope') ?? 'college';
    const strictOnly = q.get('strictOnly') === 'true';
    const rows = D.people.map(([name, initials, rating, score, streak, strict]) => ({ name, initials, rating, score: strictOnly ? Math.round(score * strict) : score, streak, strict }))
      .concat(session().signedIn ? { name: state.me.name, initials: state.me.initials, rating: state.me.rating, score: state.me.score, streak: state.me.streak, strict: state.me.strictShare, me: true } : [])
      .sort((a, b) => b.score - a.score).map((r, i) => ({ rank: i + 1, ...r }));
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
const PUBLIC_GET = /^\/(topics|practice|sql\/[\w-]+|problems(\/[\w-]+(\/companies)?)?|companies|algorithms(\/[\w-]+)?|videos\/[\w-]+|tracks(\/[\w-]+)?|leaderboards|store|topics\/categories|study\/.+|profiles\/(?!me$)[\w-]+)$/;

export async function handle(method, url, body = {}) {
  await sleep(120 + Math.random() * 180);
  const [path, qs = ''] = url.split('?');
  const q = new URLSearchParams(qs);
  for (const [m, re, fn] of routes) {
    const match = m === method && path.match(re);
    if (match) {
      if (!/^\/(auth|me)/.test(path) && !(method === 'GET' && PUBLIC_GET.test(path))) requireAuth();
      return structuredClone((await fn(match.slice(1), body ?? {}, q)) ?? null);
    }
  }
  throw new ApiError({ status: 404, code: 'not_found', message: `No mock for ${method} ${path}` });
}
