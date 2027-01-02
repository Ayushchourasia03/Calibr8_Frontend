import { ApiError, USE_MOCKS, api, beacon, endServerSession } from './client';
import { startSync } from './sync';
import * as A from './adapters';
import { endSession, hasSession, startSession } from '@/lib/session';
import { buildRevision } from '@/lib/revision';
import { adoptGuestWork, attemptLog, deviceHistory, drafts, localUser, notes, setLocalUser, strictConsent } from '@/lib/localData';
import { clearAudio } from '@/lib/audioNotes';

/*
 * Every call the front end makes.
 *
 * Real mode (default) talks to the Calibr8 backend; the contract is backend/APIdetails.md and
 * the shape translations live in ./adapters.js. A few features have no backend yet (concept
 * videos, tracks, algorithms, dry run, revision, SQL practice, payments). Those read the
 * content in src/preview and are labelled as previews in the UI.
 *
 * Mock mode (VITE_USE_MOCKS=true) keeps the original in-browser mock API.
 */

/** Preview content for features the backend does not serve yet. Kept apart from the mock API, which never ships. */
const preview = async (method, path, body) => (await import('@/preview')).preview(method, path, body);

const notAvailable = (what) => {
  throw new ApiError({ status: 501, code: 'NOT_AVAILABLE', message: `${what} is not available yet.` });
};

// attempts are a front-end idea: "<mode>:<problem slug>". The backend judges by problem.

const attemptOf = (attemptId = '') => {
  const i = attemptId.indexOf(':');
  return i > 0 ? { mode: attemptId.slice(0, i), problemId: attemptId.slice(i + 1) } : { mode: 'relaxed', problemId: attemptId };
};

/** Read-only theme catalogue shown to guests (GET /api/themes needs a token). */
const GUEST_THEMES = [
  ['default', 'Default', 0, '#2F7BFF'], ['mono', 'Monochrome', 350, '#161616'], ['pearl', 'Pearl', 350, '#ECECEE'],
  ['frost', 'Frost', 400, '#EEF0FA'], ['editorial', 'Editorial', 400, '#F7F4EE'], ['orbit', 'Orbit', 450, '#35E6FF'],
  ['anime', 'Sakura Manga', 700, '#FF4F8B'], ['comic', 'Hero Comic', 700, '#E5232B'], ['storybook', 'Storybook Kingdom', 700, '#C9922E'],
  ['arcade', 'Arcade', 800, '#FF2E97'], ['racer', 'Racer', 800, '#FF1E1E'], ['golden', 'Golden Hour', 700, '#FF8A3D'],
].map(([slug, name, price, previewColor]) => ({ slug, name, price, previewColor, isDefault: slug === 'default', owned: slug === 'default', applied: slug === 'default' }));

const toStoreTheme = (t) => ({
  id: t.slug, name: t.name, coins: t.price, owned: !!t.owned, applied: !!t.applied, previewColor: t.previewColor, isDefault: !!t.isDefault,
  note: t.isDefault ? 'Free · light and dark' : `${t.price} coins`,
});

const pickAcademic = (u) => (u ? { college: u.college, branch: u.branch, batch: u.batch, state: u.state, country: u.country } : {});

/** Level saves rewrite the whole list on the server, so they queue: two quick clicks never overwrite each other. */
let levelQueue = Promise.resolve();
async function saveLevel(slug, level) {
  const status = await api.get('/onboarding/status');
  const sel = new Map((status.user.topics ?? []).map((ut) => [ut.topic.slug, String(ut.level).toLowerCase()]));
  sel.set(slug, level);
  await api.post('/onboarding', { topicSelections: [...sel].map(([topicId, lv]) => ({ topicId, level: lv })) });
  return { slug, level };
}

async function signedIn(res) {
  adoptGuestWork(res.user?.id); // before the session: pages refetch as soon as it starts
  startSession(res);
  return { onboarded: !!res.user?.onboarded, isNewUser: !!res.isNewUser, rewards: res.rewards };
}

const real = {
  // ---------- session ----------
  async me() {
    if (!hasSession()) return null;
    // /auth/me has the header stats (and grants the daily login coin); /users/me adds college, branch, batch, state, country
    const [me, profile] = await Promise.all([api.get('/auth/me'), api.get('/users/me').catch(() => null)]);
    setLocalUser(me.user.id);
    startSync();
    return { ...A.toMe({ ...me, user: { ...profile?.user, ...me.user, ...pickAcademic(profile?.user) } }), strictConsentAt: strictConsent.get() };
  },
  login: (email, password) => api.post('/auth/login', { email, password }, { auth: false }).then(signedIn),
  register: (name, email, password) => api.post('/auth/register', { name, email, password }, { auth: false }).then(signedIn),
  oauthStart: (provider, challenge) => api.post(`/auth/oauth/${provider}/start`, { challenge }, { auth: false }),
  oauthComplete: (code, verifier) => api.post('/auth/oauth/complete', { code, verifier }, { auth: false }).then(signedIn),
  async logout() {
    try {
      await endServerSession();
    } finally {
      endSession();
      setLocalUser(null);
    }
    return null;
  },
  async logoutAll() {
    try {
      await api.post('/auth/logout-all');
    } finally {
      endSession();
      setLocalUser(null);
    }
  },
  async changePassword(currentPassword, newPassword) {
    const res = await api.post('/auth/change-password', { currentPassword, newPassword });
    startSession(res); // every other session was signed out
    return res;
  },
  async deleteAccount(password) {
    await api.del('/users/me', { body: { ...(password ? { password } : {}), confirm: 'DELETE' } });
    await clearAudio(localUser()).catch(() => {});
    endSession();
    setLocalUser(null);
  },
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }, { auth: false }),
  async resetPassword(token, newPassword) {
    const res = await api.post('/auth/reset-password', { token, newPassword }, { auth: false });
    endSession(); // the reset signed every device out
    return res;
  },
  exportData: () => api.get('/users/me/export'),

  // ---------- profile ----------
  async updateMe(patch) {
    const jobs = [];
    const profile = {};
    for (const k of ['name', 'college', 'branch', 'batch', 'state', 'country']) if (patch[k] !== undefined) profile[k] = patch[k];
    if (Object.keys(profile).length) jobs.push(api.patch('/users/me', profile));
    if (patch.preferredLanguage) jobs.push(api.patch('/users/me/language', { language: A.langKey(patch.preferredLanguage) }));
    if (patch.strictConsentAt) strictConsent.set(patch.strictConsentAt);
    if (!jobs.length && !patch.strictConsentAt) notAvailable('Saving this setting');
    await Promise.all(jobs);
    return { ok: true };
  },
  githubLinkUrl: () => api.get('/social/github/link-url'),
  completeGithubLink: (code) => api.post('/social/github/complete', { code }),
  githubProfileLinkUrl: (next) => api.get('/auth/github/start', { query: { mode: 'link', next } }),
  githubProfile: () => api.get('/profiles/github').catch((error) => {
    if (error?.code === 'NOT_LINKED') return null;
    throw error;
  }),
  refreshGithubProfile: () => api.post('/profiles/github/refresh'),
  unlinkGithubProfile: () => api.del('/profiles/github'),
  githubProjects: (userId) => api.get(`/profiles/${encodeURIComponent(userId)}/github/projects`),
  createGithubProject: (project) => api.post('/profiles/github/projects', project),
  updateGithubProject: (projectId, project) => api.patch(`/profiles/github/projects/${encodeURIComponent(projectId)}`, project),
  deleteGithubProject: (projectId) => api.del(`/profiles/github/projects/${encodeURIComponent(projectId)}`),
  upvoteGithubProject: (projectId) => api.post(`/profiles/github/projects/${encodeURIComponent(projectId)}/upvote`),
  unlinkSocial: (provider) => api.del(`/social/${provider}`),

  // ---------- onboarding and levels ----------
  async topics() {
    const [all, status] = await Promise.all([
      api.get('/topics', { query: { category: 'dsa' } }),
      hasSession() ? api.get('/onboarding/status').catch(() => null) : null,
    ]);
    const levels = Object.fromEntries((status?.user?.topics ?? []).map((ut) => [ut.topic.slug, String(ut.level).toLowerCase()]));
    return all.topics.map((t) => A.toTopic(t, levels[t.canonicalSlug ?? t.slug]));
  },
  /** levels: { [calibration topic slug]: 'easy' | 'medium' | 'hard' } */
  onboarding: ({ levels, bar }) =>
    api.post('/onboarding', { difficulty: bar ?? 'easy', topicSelections: Object.entries(levels ?? {}).map(([topicId, level]) => ({ topicId, level })) }),
  setLevel(slug, level) {
    const saved = levelQueue.then(() => saveLevel(slug, level));
    levelQueue = saved.catch(() => {});
    return saved;
  },

  // ---------- daily ----------
  async daily() {
    const [d, h] = await Promise.all([api.get('/daily-problem'), api.get('/daily-problem/history', { query: { limit: 14 } }).catch(() => null)]);
    return A.toDaily(d, h?.history ?? []);
  },
  dailyRecommendation: () => api.post('/ananya/daily-recommendation'),
  /** Built from the submissions of every device; only from this one when the server can't list them. */
  async revision() {
    const local = deviceHistory();
    const res = hasSession() ? await api.get('/execution/submissions', { query: { limit: 300 } }).catch(() => null) : null;
    return buildRevision({ ...local, attempts: res ? A.toAttemptsByProblem(res.submissions) : local.attempts });
  },

  // ---------- problems ----------
  async problems(query = {}) {
    const status = query.status === 'solved' || query.status === 'todo' ? query.status : query.hideSolved === 'true' ? 'todo' : undefined;
    const res = await api.get('/problems', {
      query: { search: query.q, difficulty: A.toApiDifficulty(query.difficulty), topic: query.topic, status: hasSession() || status !== 'solved' ? status : undefined, company: query.company, sort: query.sort, page: query.page, limit: query.limit },
    });
    let items = res.data.map(A.toProblemRow);
    if (query.sort === 'acceptance') items = [...items].sort((a, b) => (b.acceptance ?? -1) - (a.acceptance ?? -1));
    if (query.sort === 'points') items = [...items].sort((a, b) => b.points - a.points);
    return { items, total: res.total ?? items.length, page: res.page ?? 1, limit: res.limit ?? items.length, totalPages: res.totalPages ?? 1, company: res.company };
  },
  problemCompanies: (id) => api.get(`/problems/${encodeURIComponent(id)}/companies`),
  /** Companies with at least one of our questions, most questions first. */
  async companies() {
    const { companies } = await api.get('/companies', { query: { hostedOnly: 'true' } });
    return companies.map((c) => ({ slug: c.slug, name: c.name, count: c.problemCount ?? c.hostedCount })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  },
  async problem(id) {
    // the detail has no topic or acceptance; the list row does, so look up that one row. By slug, not title:
    // the search also reads tags, and a title like "Binary Search" matches every problem with that tag
    const res = await api.get(`/problems/${encodeURIComponent(id)}`);
    const past = hasSession() ? api.get('/execution/submissions', { query: { problem: res.data.slug, limit: 20 } }).catch(() => null) : null;
    const found = await api.get('/problems', { query: { search: res.data.slug, page: 1, limit: 100 } }).catch(() => null);
    const row = found?.data.find((p) => p.slug === res.data.slug);
    const detail = A.toProblemDetail({ ...res.data, topic: row?.topic, topicSlug: row?.topicSlug }, A.mergeAttempts((await past)?.submissions, attemptLog.list(res.data.slug)));
    return { ...detail, acceptance: row?.acceptanceRate == null ? null : row.acceptanceRate / 100, solved: !!row?.isSolved };
  },
  categories: () => api.get('/topics/categories'),
  categoryProblems: (slug) => api.get(`/topics/dsa/${encodeURIComponent(slug)}/problems`),
  languages: () => api.get('/execution/languages'),
  sqlProblem: (id) => preview('GET', `/sql/${id}`),
  report: (id, { kind, text }) => api.post(`/problems/${encodeURIComponent(id)}/report`, { kind, text }),
  /** { pattern, hints: [{ level, name, text }] }: free, general to the pattern behind the problem. */
  patternHints: (id) => api.get(`/problems/${encodeURIComponent(id)}/hints`),

  // ---------- attempts (judged by the backend per problem) ----------
  openAttempt: async (problemId, mode) => ({ id: `${mode}:${problemId}`, problemId, mode }),
  revealHint: () => notAvailable('Hints for this problem'),
  saveNote: async (problemId, text) => (notes.set(problemId, text), { ok: true }),
  saveDraft: async (attemptId, code, language) => (drafts.set(attemptOf(attemptId).problemId, language, code), { savedAt: new Date().toISOString() }),
  async runSample(attemptId, code, language) {
    const { problemId } = attemptOf(attemptId);
    const res = await api.post(`/problems/${encodeURIComponent(problemId)}/run`, { language: A.langKey(language), code });
    return A.toRunResult(res);
  },
  async submit(attemptId, code, language) {
    const { problemId, mode } = attemptOf(attemptId);
    const res = await api.post(`/problems/${encodeURIComponent(problemId)}/submit`, { language: A.langKey(language), code, mode, wait: true });
    const sub = A.toSubmission(res, { mode, language });
    attemptLog.add(problemId, { id: sub.id, tier: sub.tier, verdict: sub.verdictLabel, mode, language, points: sub.points, code });
    return sub;
  },
  submission: async (id) => A.toSubmission((await api.get(`/execution/submissions/${encodeURIComponent(id)}`)).submission),
  /** The AI review: how well the approach is explained and, in strict mode, how likely the code is AI-written. */
  review: async (id) => (await api.get(`/execution/submissions/${encodeURIComponent(id)}/review`)).review,
  requestReview: async (id, approach) => (await api.post(`/execution/submissions/${encodeURIComponent(id)}/review`, { approach })).review,
  reflection: async (attemptId, text) => (notes.set(`idea.${attemptOf(attemptId).problemId}`, text), { ok: true }),
  complexityQuiz: async () => ({ bonus: 0 }),
  unlockAttempt: async () => ({ unlocked: true }),
  quickCheck: async () => ({ passed: true }),
  heartbeat: async () => ({ ok: true }),
  heartbeatBeacon: () => true,

  // ---------- learning ----------
  dryRun: (attemptId, input) => preview('POST', '/dry-runs', { attemptId, input }),
  practice: () => preview('GET', '/practice'),
  algorithms: () => preview('GET', '/algorithms'),
  algorithm: (slug) => preview('GET', `/algorithms/${slug}`),
  video: (topic) => preview('GET', `/videos/${topic}`),
  videoProgress: async (topic, segments) => ({ segments }),
  videoCheck: (topic, answers) => preview('POST', `/videos/${topic}/check`, { answers }),

  // ---------- study material ----------
  studySubjects: () => api.get('/study/subjects'),
  studySubject: (slug) => api.get(`/study/subjects/${encodeURIComponent(slug)}`),
  studyChapterTopics: (chapterId) => api.get(`/study/chapters/${encodeURIComponent(chapterId)}/topics`),
  studyTopic: (slug) => api.get(`/study/topics/${encodeURIComponent(slug)}`),
  studySubmit: (slug, answers) => api.post(`/study/topics/${encodeURIComponent(slug)}/submit`, { answers }),

  // ---------- tracks (preview) ----------
  tracks: () => preview('GET', '/tracks'),
  track: (id) => preview('GET', `/tracks/${id}`),
  assessment: (id) => preview('GET', `/tracks/${id}/assessment`),
  submitAssessment: (id, answers) => preview('POST', `/tracks/${id}/assessment`, { answers }),

  // ---------- social ----------
  /** query: { scope, me } — scope is a front-end scope id; non-global boards use the user's own college/state/… */
  async rankings({ scope = 'global', me, page = 1 } = {}) {
    const field = { india: 'country', state: 'state', college: 'college', batch: 'batch' }[scope];
    if (field && !hasSession()) return { scope, rows: [], around: [], me: null, needsSignIn: true };
    const value = field === 'college' ? me?.college?.name : field ? me?.[field] : undefined;
    if (field && !value) return { scope, rows: [], around: [], me: null, missingField: field };
    const res = await api.get('/rankings', { query: { scope: field ? (field === 'country' ? 'country' : field) : 'global', [field]: value, page, limit: 100 } });
    const rows = res.data.map(A.toRankingRow);
    const mine = rows.find((r) => r.me);
    return { scope, rows, around: [], me: mine ? { rank: mine.rank } : null, total: res.total ?? rows.length, nextPage: page < res.totalPages ? page + 1 : undefined };
  },
  async profile(handle = 'me') {
    // there is no public profile endpoint yet; never show someone else's numbers under this name
    if (handle !== 'me') throw new ApiError({ status: 501, code: 'PROFILE_NOT_PUBLIC', message: 'Public profiles are not open yet.' });
    const [overview, solvedPage, status] = await Promise.all([
      api.get('/users/me/overview'),
      api.get('/problems', { query: { status: 'solved', page: 1, limit: 1 } }), // only the total is needed
      api.get('/onboarding/status').catch(() => null),
    ]);
    const me = A.toMe({ user: overview.user });
    const solved = solvedPage.total ?? 0;
    const topics = (status?.user?.topics ?? overview.user.topics ?? []).map((ut) => A.toTopic(ut.topic, ut.level));
    return {
      ...me,
      solved,
      topics,
      ratingHistory: null,
      heatmap: A.toHeatmap(overview.activity),
      activityTotal: overview.total ?? 0,
      activeDays: overview.activeDays ?? 0,
      badges: [
        ['Award', 'First solve', solved >= 1, 'Solve one problem'],
        ['Trophy', '10 problems', solved >= 10, `Solve 10 problems · ${Math.min(solved, 10)}/10`],
        ['Flame', '7-day streak', me.longestStreak >= 7, `Daily question 7 days in a row · best ${Math.min(me.longestStreak, 7)}/7`],
        ['Coins', '500 coins', me.coins >= 500, `Save up 500 coins · ${Math.min(me.coins, 500)}/500`],
        ['Gem', 'Rating 1,300', me.rating >= 1300, `Reach a rating of 1,300 · now ${me.rating}`],
        ['Star', '30-day streak', me.longestStreak >= 30, `Daily question 30 days in a row · best ${Math.min(me.longestStreak, 30)}/30`],
      ],
    };
  },
  verifyCollege: () => notAvailable('College email verification'),

  // ---------- economy ----------
  async store() {
    // only themes exist in the backend store; the other sections stay empty (and hidden)
    const empty = { editorLooks: [], avatars: [], dryRuns: [], coinPacks: [], purchases: [] };
    const catalogue = { ...empty, themes: GUEST_THEMES.map(toStoreTheme), coins: 0, ledger: [], guest: true };
    if (!hasSession()) return catalogue;
    try {
      // the first request after a server restart can be slow or fail once; try the catalogue again before giving up
      const load = () => Promise.all([api.get('/themes'), api.get('/coins/history', { query: { limit: 50 } }).catch(() => ({ transactions: [] }))]);
      const [themes, history] = await load().catch(async (err) => {
        if (err?.name === 'AbortError' || (err?.status >= 400 && err?.status < 500 && err?.status !== 429)) throw err;
        await new Promise((r) => setTimeout(r, 1200));
        return load();
      });
      return { ...empty, themes: themes.themes.map(toStoreTheme), coins: themes.coins, ledger: history.transactions.map(A.toLedgerRow), ledgerHasMore: !!history.hasMore };
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      // Session ended (the client already dropped the token) or the server is unreachable:
      // the catalogue is static, so the Store still opens; only coins and owned themes are missing.
      return hasSession() ? { ...catalogue, offline: true } : catalogue;
    }
  },
  async coinHistory(offset) {
    const res = await api.get('/coins/history', { query: { limit: 50, offset } });
    return { rows: res.transactions.map(A.toLedgerRow), nextOffset: res.hasMore ? offset + res.transactions.length : undefined };
  },
  purchase: (itemId) => api.post(`/themes/${encodeURIComponent(itemId)}/buy`),
  applyTheme: (slug) => api.put('/themes/apply', { slug }),
  /** The theme this account has on, wherever it signs in. */
  activeTheme: () => api.get('/themes/me'),
  coinBalance: () => api.get('/coins/balance'),
  createOrder: () => notAvailable('Buying coins with money'),
  order: () => notAvailable('Buying coins with money'),
};

/** The original in-browser mock API (VITE_USE_MOCKS=true). */
const mock = {
  ...real,
  me: () => api.get('/me'),
  updateMe: (patch) => api.patch('/me', patch),
  login: (email) => api.post('/auth/login', { email }),
  register: (name, email) => api.post('/auth/register', { name, email }),
  oauthStart: () => notAvailable('Social sign-in in mock mode'),
  githubProfileLinkUrl: () => notAvailable('GitHub profile linking in mock mode'),
  githubProfile: async () => null,
  refreshGithubProfile: () => notAvailable('GitHub profile refresh in mock mode'),
  unlinkGithubProfile: () => notAvailable('GitHub profile unlinking in mock mode'),
  githubProjects: async () => [],
  createGithubProject: () => notAvailable('GitHub project editing in mock mode'),
  updateGithubProject: () => notAvailable('GitHub project editing in mock mode'),
  deleteGithubProject: () => notAvailable('GitHub project editing in mock mode'),
  upvoteGithubProject: () => notAvailable('GitHub project voting in mock mode'),
  logout: () => api.post('/auth/logout'),
  onboarding: (payload) => api.post('/onboarding', payload),
  topics: () => api.get('/topics'),
  setLevel: (slug, level) => api.patch(`/topics/${slug}/level`, { level }),
  daily: () => api.get('/daily'),
  activeTheme: async () => null,
  patternHints: () => notAvailable('Hints in mock mode'),
  forgotPassword: async () => ({ ok: true }),
  resetPassword: async () => ({ ok: true }),
  exportData: () => api.get('/me'),
  dailyRecommendation: async () => ({
    status: 'no_candidates',
    message: 'Daily recommendations are unavailable in mock mode.',
  }),
  revision: () => api.get('/revision'),
  problems: (query) => api.get('/problems', { query }),
  problem: (id) => api.get(`/problems/${id}`),
  problemCompanies: (id) => api.get(`/problems/${id}/companies`),
  companies: () => api.get('/companies'),
  sqlProblem: (id) => api.get(`/sql/${id}`),
  report: (id, payload) => api.post(`/problems/${id}/reports`, payload),
  openAttempt: (problemId, mode) => api.post('/attempts', { problemId, mode }),
  revealHint: (attemptId, level) => api.post(`/attempts/${attemptId}/hints`, { level }),
  saveNote: (problemId, text) => api.patch(`/problems/${problemId}/note`, { text }),
  saveDraft: (attemptId, code, language) => api.patch(`/attempts/${attemptId}/draft`, { code, language }),
  runSample: (attemptId, code, language, input) => api.post(`/attempts/${attemptId}/run`, { code, language, input }),
  submit: (attemptId, code, language) => api.post('/submissions', { attemptId, code, language }),
  submission: (id) => api.get(`/submissions/${id}`),
  review: (id) => api.get(`/submissions/${id}/review`),
  requestReview: (id, approach) => api.post(`/submissions/${id}/review`, { approach }),
  reflection: (attemptId, text) => api.post(`/attempts/${attemptId}/reflection`, { text }),
  complexityQuiz: (attemptId, answers) => api.post(`/attempts/${attemptId}/complexity`, answers),
  unlockAttempt: (attemptId) => api.post(`/attempts/${attemptId}/unlock`),
  quickCheck: (attemptId, answer) => api.post(`/attempts/${attemptId}/quick-check`, { answer }),
  heartbeat: (attemptId, payload) => api.post(`/attempts/${attemptId}/heartbeat`, payload),
  heartbeatBeacon: (attemptId, payload) => beacon(`/attempts/${attemptId}/heartbeat`, payload),
  dryRun: (attemptId, input) => api.post('/dry-runs', { attemptId, input }),
  practice: () => api.get('/practice'),
  algorithms: () => api.get('/algorithms'),
  algorithm: (slug) => api.get(`/algorithms/${slug}`),
  video: (topic) => api.get(`/videos/${topic}`),
  videoProgress: (topic, segments) => api.post(`/videos/${topic}/progress`, { segments }),
  videoCheck: (topic, answers) => api.post(`/videos/${topic}/check`, { answers }),
  tracks: () => api.get('/tracks'),
  track: (id) => api.get(`/tracks/${id}`),
  assessment: (id) => api.get(`/tracks/${id}/assessment`),
  submitAssessment: (id, answers) => api.post(`/tracks/${id}/assessment`, { answers }),
  rankings: (query) => api.get('/leaderboards', { query }),
  profile: (handle = 'me') => api.get(`/profiles/${handle}`),
  verifyCollege: (email) => api.post('/colleges/verify', { email }),
  store: () => api.get('/store'),
  purchase: (itemId) => api.post('/store/purchases', { itemId }),
  createOrder: (packId, method) => api.post('/payments/orders', { packId, method }),
  order: (id) => api.get(`/payments/orders/${id}`),
};

/** In development every real answer is compared with the shared contract; production skips it (and the schema code). */
function checked(layer) {
  const check = (name) => (data) => import('./schemas').then((m) => m.checkShape(name, data));
  const names = ['me', 'topics', 'problems', 'problem', 'runSample', 'submit', 'daily', 'rankings', 'store'];
  return { ...layer, ...Object.fromEntries(names.map((n) => [n, (...args) => layer[n](...args).then(check(n))])) };
}

export const endpoints = USE_MOCKS ? mock : import.meta.env.DEV && import.meta.env.MODE !== 'test' ? checked(real) : real;
