/**
 * Map Calibr8 backend responses (backend/APIdetails.md) to the shapes the pages use.
 * Keep every translation here so pages never depend on raw API field names.
 */
import { START_RATING } from '@/config';

// ---------- languages ----------
/** Editor label → backend language key. Only languages the judge supports. */
export const LANG_KEY = { 'C++': 'cpp', Java: 'java', Python3: 'python', JavaScript: 'javascript', C: 'c' };
export const LANG_LABEL = Object.fromEntries(Object.entries(LANG_KEY).map(([l, k]) => [k, l]));
export const langKey = (label) => LANG_KEY[label] ?? String(label ?? 'cpp').toLowerCase();

// ---------- small helpers ----------
// Fallback only: the database value (`points`) is what gets awarded. Mirrors backend/src/utils/problemPoints.js.
export const POINTS = { easy: 10, medium: 15, hard: 25 };
export const lower = (s) => String(s ?? '').toLowerCase();
export const slugify = (s) => lower(s).trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : s);
export const toApiDifficulty = (d) => (d ? cap(d) : undefined);

export function initialsOf(name = '') {
  const parts = name.replace(/@.*/, '').trim().split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}

/** "2026-12-03" for a Date in India time, which is how the backend counts days. */
export function istDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
}

// ---------- user ----------
export function toMe({ user, stats }) {
  const name = user.name ?? '';
  // public, so never made from the email: the first name plus the end of the account id
  const handle = [slugify(name.trim().split(/\s+/)[0]), slugify(user.id).slice(-6)].filter(Boolean).join('-') || 'me';
  return {
    id: user.id,
    name,
    firstName: name.trim().split(/\s+/)[0] || 'there',
    initials: initialsOf(name || user.email),
    handle,
    email: user.email,
    college: { name: user.college ?? '', verified: false, email: '' },
    branch: user.branch ?? '',
    batch: user.batch ?? '',
    state: user.state ?? '',
    country: user.country ?? '',
    onboarded: !!user.onboarded,
    calibrating: false,
    score: stats?.score ?? Math.floor((user.score ?? 0) / 10),
    rating: stats?.rating ?? user.rating ?? 800,
    tierLabel: stats?.tier ?? user.tier,
    coins: stats?.coins ?? user.coins ?? 0,
    coinsEarnedToday: user.coinsEarnedToday ?? 0,
    streak: stats?.streak ?? user.streak ?? 0,
    longestStreak: stats?.longestStreak ?? user.longestStreak ?? 0,
    strictShare: (user.strictPercent ?? 0) / 100,
    preferredLanguage: LANG_LABEL[user.preferredLanguage] ?? 'C++',
    socialAccounts: user.socialAccounts ?? [],
    joinedAt: user.createdAt,
    // Not tracked by the API yet; kept so existing widgets render sensibly.
    freezes: 0,
    demotionShieldDays: 0,
    freeDryRuns: 0,
    strictConsentAt: null,
    accommodation: false,
  };
}

// ---------- topics ----------
const TOPIC_ICON = {
  'dsa-arrays': 'Grid3x3', 'dsa-strings': 'Type', 'dsa-recursion': 'RefreshCw', 'dsa-graphs': 'Share2',
  'dsa-sliding-window': 'Layers', 'dsa-dp': 'Table2', 'dsa-graphs-dp': 'Network', 'dsa-linked-list': 'Route',
  'dsa-stack-queue': 'Box', 'dsa-trees': 'GitBranch',
  array: 'Grid3x3', string: 'Type', recursion: 'RefreshCw', graphs: 'Share2', 'linked-list': 'Route',
  stack: 'Box', 'stack-and-queue': 'Box', trees: 'GitBranch', tree: 'GitBranch', graph: 'Share2',
  'dynamic-programming': 'Table2', 'sliding-window': 'Layers', 'binary-search': 'Search', 'two-pointers': 'ArrowUpDown', math: 'Hash',
};
export const topicIcon = (slug) => TOPIC_ICON[slug] ?? 'Code2';

/** Calibration topic + the user's level for it (from onboarding status). */
export function toTopic(t, level) {
  const lv = level == null ? null : String(level).toLowerCase();
  return {
    id: t.id,
    slug: t.slug,
    name: t.name.replace(/^DSA\s*-\s*/i, ''),
    icon: topicIcon(t.slug),
    area: t.category == null || lower(t.category) === 'dsa' ? 'coding' : 'cs',
    level: lv ?? 'easy',
    chosen: !!lv,
    health: 'none',
    rating: START_RATING[lv ?? 'easy'],
    solved: 0,
    sample: 0,
  };
}

// ---------- problems ----------
export function toProblemRow(p) {
  return {
    id: p.slug,
    number: p.problemNumber,
    title: p.title,
    topic: p.topic ?? p.tags?.[0] ?? 'Other',
    topicSlug: p.topicSlug ?? slugify(p.topic ?? p.tags?.[0] ?? 'other'),
    tags: p.tags ?? [],
    difficulty: lower(p.difficulty),
    acceptance: p.acceptanceRate == null ? null : p.acceptanceRate / 100,
    status: p.isSolved ? 'solved' : 'todo',
    points: p.points ?? POINTS[lower(p.difficulty)] ?? 10,
    solvedCount: p.solvedCount ?? 0,
    // who asks it: left out by older servers
    companies: p.companies,
    companyCount: p.companyCount ?? 0,
    companyMatch: p.companyMatch ?? null,
    askedOften: p.companyFrequency,
  };
}

/** Turn the plain-text description into statement blocks (paragraphs, "Input Format:" headings, examples). */
export function toStatement(description = '', examples = []) {
  const blocks = [];
  for (const chunk of description.split(/\n{2,}/)) {
    const lines = chunk.split('\n').map((l) => l.trimEnd()).filter(Boolean);
    if (!lines.length) continue;
    // a line of its own like ![What it shows](https://…/picture.png)
    const picture = lines.length === 1 && lines[0].match(/^!\[([^\]]*)\]\((https:\/\/[^\s)]+)\)$/);
    if (picture) {
      blocks.push({ type: 'img', alt: picture[1], src: picture[2] });
      continue;
    }
    const head = lines[0].match(/^([A-Z][\w ]{2,30}):\s*$/);
    if (head) {
      blocks.push({ type: 'h', text: head[1] });
      const rest = lines.slice(1);
      if (rest.length > 1) blocks.push({ type: 'ul', items: rest });
      else if (rest.length) blocks.push({ type: 'p', text: rest[0] });
    } else {
      blocks.push({ type: 'p', text: lines.join(' ') });
    }
  }
  examples.forEach((e, i) => {
    blocks.push({ type: 'h', text: examples.length > 1 ? `Example ${i + 1}` : 'Example' });
    blocks.push({ type: 'pre', text: [`Input:  ${e.input}`, `Output: ${e.output}`, e.explanation && `Why:    ${e.explanation}`].filter(Boolean).join('\n') });
  });
  return blocks;
}

export function toProblemDetail(d, attempts = []) {
  const difficulty = lower(d.difficulty);
  const topicName = d.topic ?? d.tags?.[0] ?? 'Problems';
  const templates = d.userTemplates ?? d.templates ?? {};
  const starterCode = Object.fromEntries(Object.entries(templates).filter(([k]) => LANG_LABEL[k]).map(([k, code]) => [LANG_LABEL[k], code]));
  const visible = (d.testcases ?? []).filter((t) => t.isVisible !== false);
  return {
    id: d.slug,
    number: d.problemNumber,
    title: d.title,
    topic: { slug: d.topicSlug ?? slugify(topicName), name: topicName },
    difficulty,
    basePoints: d.points ?? POINTS[difficulty] ?? 10,
    acceptance: null,
    solvedCount: d.solvedCount ?? 0,
    timeLimit: d.timeLimit,
    memoryLimit: d.memoryLimit,
    statement: toStatement(d.description, d.examples ?? []),
    samples: visible.map((t) => ({ input: t.input ?? t.stdinSmall, output: t.output ?? t.expectedSmall })),
    sample: visible[0] ? { input: visible[0].input, output: visible[0].output } : null,
    languages: Object.keys(starterCode).length ? Object.keys(LANG_KEY).filter((l) => starterCode[l]) : Object.keys(LANG_KEY),
    starterCode,
    attempts,
    hints: [],
    explanation: [],
    mistakes: [],
    similar: [],
    bestScore: 0,
  };
}

// ---------- run / submit ----------
export function toRunResult(r) {
  return {
    verdict: r.verdict,
    passed: r.verdict === 'Accepted',
    passedCount: r.passedCount,
    totalCount: r.totalCount,
    cases: (r.results ?? []).map((c) => ({
      index: c.index ?? c.testIndex,
      input: c.input,
      expected: c.expected,
      actual: c.actual,
      status: c.status,
      passed: c.passed,
      timeMs: c.timeMs,
      memoryKb: c.memoryKb,
      error: c.errorText,
    })),
  };
}

const VERDICT_LABEL = {
  ACCEPTED: 'Accepted', WRONG_ANSWER: 'Wrong answer', TIME_LIMIT_EXCEEDED: 'Time limit exceeded', MEMORY_LIMIT_EXCEEDED: 'Memory limit exceeded',
  RUNTIME_ERROR: 'Runtime error', COMPILATION_ERROR: 'Compilation error', PROCESSING: 'Judging', QUEUED: 'Queued', ERROR: 'Judge error',
};
export const verdictLabel = (v) => VERDICT_LABEL[v] ?? v;
export const tierNumber = (tierReached) => Number(/Tier (\d)/.exec(tierReached ?? '')?.[1] ?? 0);

export function toSubmission(s, { mode = 'relaxed', language } = {}) {
  const tier = s.verdict === 'ACCEPTED' ? 3 : tierNumber(s.tierReached);
  const ff = s.firstFailure;
  const executed = s.results ?? [];
  return {
    id: s.submissionId ?? s.id,
    verdict: s.verdict === 'ACCEPTED' ? 'accepted' : s.verdict === 'PROCESSING' || s.verdict === 'QUEUED' ? 'pending' : 'failed',
    verdictLabel: verdictLabel(s.verdict),
    rawVerdict: s.verdict,
    tier,
    mode: s.mode ?? mode,
    language,
    passedCount: s.passedCount,
    totalCount: s.totalCount,
    time: s.time,
    memoryKb: s.memory,
    failure: ff
      ? {
          kind: ff.status ?? verdictLabel(s.verdict),
          tier: Math.min(3, tier + 1),
          test: ff.testIndex == null ? null : executed.findIndex((r) => r.testIndex === ff.testIndex) + 1 || ff.testIndex + 1,
          of: s.totalCount,
          message: ff.message,
          error: ff.errorText,
        }
      : null,
    firstFailingCase: ff?.input != null ? `Input: ${ff.input}\nExpected: ${ff.expected ?? ''}\nGot: ${ff.actual ?? ''}` : null,
    complexity: s.complexity ?? null,
    points: s.reward?.awarded ? s.reward.points : 0,
    reward: s.reward ?? null,
    alreadySolved: s.reward ? !s.reward.awarded : false,
    coins: s.reward?.coinsEarned ?? s.dailyProblemReward?.coins ?? 0,
    dailyReward: s.dailyProblemReward ?? null,
    stats: s.reward?.stats ?? null,
    integrity: null,
    verified: false,
    problem: s.problem,
  };
}

// ---------- submission history ----------
const toAttempt = (s) => ({ id: s.id, tier: s.tier, verdict: verdictLabel(s.status), mode: s.mode, language: LANG_LABEL[s.language] ?? s.language, code: s.code, at: s.createdAt });

/** The server's list, which covers every device, with the points this device saw when it submitted. */
export function mergeAttempts(server, local = []) {
  if (!server) return local;
  const points = new Map(local.map((a) => [a.id, a.points]));
  return server.map((s) => ({ ...toAttempt(s), points: points.get(s.id) ?? 0 }));
}

/** { [problemId]: newest-first attempts } */
export function toAttemptsByProblem(submissions = []) {
  const out = {};
  for (const s of submissions) if (s.problem) (out[s.problem.slug] ??= []).push(toAttempt(s));
  return out;
}

// ---------- daily ----------
export function toDaily(d, history = []) {
  const p = d.problem;
  const difficulty = lower(p.difficulty);
  const done = new Set(history.filter((h) => h.completed).map((h) => h.istDate));
  if (d.completed) done.add(d.istDate);
  const today = d.istDate ?? istDate();
  const week = Array.from({ length: 7 }, (_, k) => {
    const date = new Date(`${today}T12:00:00+05:30`);
    date.setDate(date.getDate() - (6 - k));
    const key = istDate(date);
    return { day: date.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' }), date: key, state: done.has(key) ? 'done' : 'todo', today: key === today };
  });
  return {
    problemId: p.slug,
    title: p.title,
    topic: p.tags?.[0] ?? 'Daily problem',
    difficulty,
    points: p.points ?? POINTS[difficulty] ?? 10,
    done: !!d.completed,
    completedAt: d.completedAt,
    result: d.completed ? { coins: d.reward?.coins ?? 2 } : null,
    reward: d.reward,
    streak: d.streak ?? 0,
    longestStreak: d.longestStreak ?? 0,
    nextRefreshAt: d.nextRefreshAt,
    istDate: today,
    chain: [],
    stretch: [],
    week,
    history: history.map((h) => ({ istDate: h.istDate, completed: h.completed, problemId: h.problem.slug, title: h.problem.title, difficulty: lower(h.problem.difficulty), topic: h.problem.tags?.[0] ?? '' })),
  };
}

// ---------- rankings ----------
export function toRankingRow(r) {
  return {
    rank: r.rank,
    name: r.name,
    initials: initialsOf(r.name),
    rating: r.rating,
    score: Math.floor((r.score ?? 0) / 10),
    streak: r.streak ?? 0,
    strict: (r.strictPercent ?? 0) / 100,
    tierLabel: r.tier,
    college: r.college,
    me: !!r.isCurrentUser,
  };
}

// ---------- activity heatmap (52 weeks × 7 days, 0..4) ----------
export function toHeatmap(activity = {}, now = new Date()) {
  const cells = [];
  // The backend keys days by India date. Step through calendar days starting
  // from today's India date (as a UTC midnight, so no time zone shifts it);
  // UTC days would miss today's solves from 00:00 to 05:30 India time.
  const end = new Date(`${istDate(now)}T00:00:00Z`);
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - (52 * 7 - 1));
  for (let i = 0; i < 52 * 7; i++) {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    const n = activity[d.toISOString().slice(0, 10)] ?? 0;
    cells.push(n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 5 ? 3 : 4);
  }
  return cells;
}

// ---------- coins ----------
const TX_LABEL = { SIGNUP_BONUS: 'Welcome coins', DAILY_LOGIN: 'Daily login', DAILY_PROBLEM: 'Daily problem solved', THEME_PURCHASE: 'Theme purchase' };
export function toLedgerRow(t) {
  return [new Date(t.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), TX_LABEL[t.type] ?? t.type, t.amount, t.balanceAfter];
}
