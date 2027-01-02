import { useEffect } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { endpoints as E } from './endpoints';
import { drafts } from '@/lib/localData';
import { APPROACH_DRAFT } from '@/lib/approach';

/** Query keys in one place so invalidation stays consistent. */
export const qk = {
  me: ['me'],
  topics: ['topics'],
  daily: ['daily'],
  revision: ['revision'],
  problems: (q) => ['problems', q],
  problem: (id) => ['problem', id],
  sql: (id) => ['sql', id],
  practice: ['practice'],
  algorithms: ['algorithms'],
  algorithm: (s) => ['algorithm', s],
  video: (t) => ['video', t],
  tracks: ['tracks'],
  track: (id) => ['track', id],
  assessment: (id) => ['assessment', id],
  rankings: (q) => ['rankings', q],
  profile: (h) => ['profile', h],
  githubProfile: ['github-profile'],
  githubProjects: (userId, viewerId = null) => ['github-projects', userId, viewerId],
  store: ['store'],
};

// ---- reads ----
/**
 * The signed-in user, or null for a guest. "Not signed in" answers (401/403, or 404 while
 * the API has no /me yet) mean guest rather than an error, and are not retried, so public
 * pages render straight away for visitors.
 */
const GUEST_STATUSES = new Set([401, 403, 404]);
export const useMe = () =>
  useQuery({
    queryKey: qk.me,
    queryFn: () =>
      E.me().catch((err) => {
        if (GUEST_STATUSES.has(err?.status)) return null;
        throw err;
      }),
    staleTime: 60_000,
    retry: (count, err) => !GUEST_STATUSES.has(err?.status) && count < 2,
  });
export const useTopics = () => useQuery({ queryKey: qk.topics, queryFn: E.topics });
export const useDaily = () => useQuery({ queryKey: qk.daily, queryFn: E.daily });
export const useRevision = (opts) => useQuery({ queryKey: qk.revision, queryFn: E.revision, ...opts });
export const useProblems = (q, opts) => useQuery({ queryKey: qk.problems(q), queryFn: () => E.problems(q), placeholderData: (prev) => prev, ...opts });
export const PROBLEMS_PER_PAGE = 30;
/** One page of the problem list for these filters. `warm(n)` fetches another page ahead of time, so opening it is instant. */
export function useProblemPage(filters, page) {
  const qc = useQueryClient();
  const ask = (n) => ({ ...filters, page: n, limit: PROBLEMS_PER_PAGE });
  const q = useProblems(ask(page));
  const pages = q.data?.totalPages ?? 1;
  const warm = (n) => { if (n >= 1 && n <= pages) void qc.prefetchQuery({ queryKey: qk.problems(ask(n)), queryFn: () => E.problems(ask(n)) }); };
  const ready = q.isSuccess && !q.isPlaceholderData;
  useEffect(() => {
    if (ready) warm(page + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, page, pages, JSON.stringify(filters)]);
  return { ...q, pages, warm };
}
/** A random problem out of everything that matches the filters, not just the page on screen. Unsolved ones come first. */
export async function randomProblem(filters) {
  const at = (q, page) => E.problems({ ...q, page, limit: 1 });
  for (const q of filters.status ? [filters] : [{ ...filters, status: 'todo' }, filters]) {
    const { items, total } = await at(q, 1);
    if (total > 1) return (await at(q, 1 + Math.floor(Math.random() * total))).items[0] ?? items[0];
    if (total) return items[0];
  }
  return undefined;
}
const LEVELS = ['easy', 'medium', 'hard'];
/** { easy: { total, solved }, … } from page totals, so the Problems page never downloads the whole list. */
export function useProblemCounts(company) {
  const { data: me } = useMe();
  const count = (q) => E.problems({ ...q, company, page: 1, limit: 1 }).then((r) => r.total);
  return useQuery({
    queryKey: [...qk.problems('counts'), me?.id ?? 'guest', company ?? ''],
    queryFn: async () => Object.fromEntries(await Promise.all(LEVELS.map(async (difficulty) => {
      const [total, solved] = await Promise.all([count({ difficulty }), me ? count({ difficulty, status: 'solved' }) : 0]);
      return [difficulty, { total, solved }];
    }))),
    enabled: me !== undefined,
    staleTime: 5 * 60_000,
  });
}
/** The question this company asks most that is not solved yet, or null when all of them are. */
export const useNextAsked = (company) => useQuery({
  queryKey: [...qk.problems('next-asked'), company],
  queryFn: () => E.problems({ company, status: 'todo', page: 1, limit: 1 }).then((r) => r.items[0] ?? null),
  staleTime: 60_000,
});
/**
 * The whole problem list. Only for pages that match problems by tag across the bank (Library, Prep Hub, lessons);
 * everything else asks for the page or the total it needs. One shared copy, refreshed after a submit.
 */
export const useAllProblems = () => useQuery({ queryKey: qk.problems({}), queryFn: () => E.problems({}), staleTime: 5 * 60_000 });
export const useProblem = (id) => useQuery({ queryKey: qk.problem(id), queryFn: () => E.problem(id), enabled: !!id });
export const useProblemCompanies = (id) => useQuery({ queryKey: ['problem-companies', id], queryFn: () => E.problemCompanies(id), enabled: !!id, staleTime: 5 * 60_000 });
export const useAskedCompanies = () => useQuery({ queryKey: ['companies'], queryFn: E.companies, staleTime: 10 * 60_000 });
export const useSqlProblem = (id) => useQuery({ queryKey: qk.sql(id), queryFn: () => E.sqlProblem(id), enabled: !!id });
export const usePractice = () => useQuery({ queryKey: qk.practice, queryFn: E.practice });
export const useAlgorithms = () => useQuery({ queryKey: qk.algorithms, queryFn: E.algorithms, staleTime: Infinity });
export const useAlgorithm = (s) => useQuery({ queryKey: qk.algorithm(s), queryFn: () => E.algorithm(s), staleTime: Infinity });
export const useVideo = (t) => useQuery({ queryKey: qk.video(t), queryFn: () => E.video(t) });
export const useTracks = () => useQuery({ queryKey: qk.tracks, queryFn: E.tracks });
export const useTrack = (id) => useQuery({ queryKey: qk.track(id), queryFn: () => E.track(id) });
export const useAssessment = (id) => useQuery({ queryKey: qk.assessment(id), queryFn: () => E.assessment(id) });
export function useRankings(q) {
  const { data: me } = useMe();
  return useInfiniteQuery({
    queryKey: [...qk.rankings(q), me?.id ?? 'guest'],
    queryFn: ({ pageParam }) => E.rankings({ ...q, me, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => last.nextPage,
    // one board: the first page's details plus the rows of every page loaded so far
    select: ({ pages }) => ({ ...pages[0], rows: pages.flatMap((p) => p.rows) }),
  });
}
export const useProfile = (h = 'me') => useQuery({ queryKey: qk.profile(h), queryFn: () => E.profile(h) });
export const useGithubProfile = () =>
  useQuery({ queryKey: qk.githubProfile, queryFn: E.githubProfile, staleTime: 60_000 });
export const useGithubProjects = (userId, viewerId = null, enabled = true) =>
  useQuery({ queryKey: qk.githubProjects(userId, viewerId), queryFn: () => E.githubProjects(userId), enabled: !!userId && enabled });
export const useSubmission = (id, initialData) => useQuery({ queryKey: ['submission', id], queryFn: () => E.submission(id), initialData, enabled: !!id });
export const useStore = () => useQuery({ queryKey: qk.store, queryFn: E.store });
/** Ledger entries after the ones the store already loaded; fetches only when asked. */
export const useOlderCoinHistory = (start, newest) =>
  useInfiniteQuery({
    // a new entry shifts every offset, so it starts a fresh list
    queryKey: [...qk.store, 'ledger', start, newest],
    queryFn: ({ pageParam }) => E.coinHistory(pageParam),
    initialPageParam: start,
    getNextPageParam: (last) => last.nextOffset,
    enabled: false,
  });
/** A payment order, asked again every 2 s until the bank answers. */
export const useOrder = (id) => useQuery({
  queryKey: ['order', id], queryFn: () => E.order(id), enabled: !!id,
  refetchInterval: (q) => (['paid', 'failed'].includes(q.state.data?.status) ? false : 2000),
});
export const useActiveTheme = (userId) => useQuery({ queryKey: ['active-theme', userId], queryFn: E.activeTheme, enabled: !!userId, staleTime: Infinity });
export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: E.categories, staleTime: 5 * 60_000 });
export const useCategoryProblems = (slug) => useQuery({ queryKey: ['category', slug], queryFn: () => E.categoryProblems(slug), enabled: !!slug });
export const useStudySubjects = () => useQuery({ queryKey: ['study'], queryFn: E.studySubjects, staleTime: 5 * 60_000 });
/** A subject with every chapter and its lessons. Older servers leave the lessons out: then each chapter is asked for its own. */
export const useStudyContents = (slug) => useQuery({
  queryKey: ['study', slug],
  queryFn: async () => {
    const s = await E.studySubject(slug);
    return { ...s, chapters: await Promise.all(s.chapters.map(async (c) => ({ ...c, topics: c.topics ?? await E.studyChapterTopics(c.id) }))) };
  },
  enabled: !!slug,
  staleTime: 5 * 60_000,
});
const studyTopic = (slug) => ({ queryKey: ['study-topic', slug], queryFn: () => E.studyTopic(slug), staleTime: 5 * 60_000 });
export const useStudyTopic = (slug) => useQuery({ ...studyTopic(slug), enabled: !!slug });
/** Fetches a lesson ahead of time, so opening it is instant. */
export function useWarmStudyTopic() {
  const qc = useQueryClient();
  return (slug) => { if (slug) void qc.prefetchQuery(studyTopic(slug)); };
}
export const useStudySubmit = () => useMutation({ mutationFn: ({ slug, answers }) => E.studySubmit(slug, answers) });

// ---- writes ----
function useInvalidate() {
  const qc = useQueryClient();
  // returning the promise makes mutations wait for the refetch before navigating on
  return (...keys) => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: k })));
}

/** Fresh start after signing in or out: every cached answer may depend on who is asking. */
function useResetSession() {
  const qc = useQueryClient();
  return () => qc.resetQueries();
}
export function useLogin() {
  const reset = useResetSession();
  return useMutation({ mutationFn: ({ email, password }) => E.login(email, password), onSuccess: reset });
}
export function useRegister() {
  const reset = useResetSession();
  return useMutation({ mutationFn: ({ name, email, password }) => E.register(name, email, password), onSuccess: reset });
}
export function useOAuthComplete() {
  const reset = useResetSession();
  return useMutation({ mutationFn: ({ code, verifier }) => E.oauthComplete(code, verifier), onSuccess: reset });
}
export function useLogout() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: E.logout, onSettled: () => qc.resetQueries() });
}
export function useLogoutAll() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: E.logoutAll, onSettled: () => qc.resetQueries() });
}
export const useChangePassword = () => useMutation({ mutationFn: ({ currentPassword, newPassword }) => E.changePassword(currentPassword, newPassword) });
export function useDeleteAccount() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ password }) => E.deleteAccount(password), onSuccess: () => qc.resetQueries() });
}
export function useUnlinkSocial() {
  const inv = useInvalidate();
  return useMutation({ mutationFn: (provider) => E.unlinkSocial(provider), onSuccess: () => inv(qk.me) });
}
export function useCompleteGithubLink() {
  const inv = useInvalidate();
  return useMutation({ mutationFn: (code) => E.completeGithubLink(code), onSuccess: () => inv(qk.me, qk.githubProfile, qk.profile('me')) });
}
export function useRefreshGithubProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: E.refreshGithubProfile,
    onSuccess: (profile) => {
      qc.setQueryData(qk.githubProfile, profile);
      return Promise.all([
        qc.invalidateQueries({ queryKey: qk.githubProfile }),
        qc.invalidateQueries({ queryKey: qk.me }),
      ]);
    },
  });
}
export function useUnlinkGithubProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: E.unlinkGithubProfile,
    onSuccess: () => Promise.all([
      qc.setQueryData(qk.githubProfile, null),
      qc.invalidateQueries({ queryKey: qk.githubProfile }),
      qc.invalidateQueries({ queryKey: qk.me }),
    ]),
  });
}
export function useCreateGithubProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: E.createGithubProject,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['github-projects'] }),
  });
}
export function useUpdateGithubProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...project }) => E.updateGithubProject(id, project),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['github-projects'] }),
  });
}
export function useDeleteGithubProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: E.deleteGithubProject,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['github-projects'] }),
  });
}
export function useUpvoteGithubProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: E.upvoteGithubProject,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['github-projects'] }),
  });
}
export function useOnboarding() {
  const qc = useQueryClient();
  const inv = useInvalidate();
  return useMutation({
    mutationFn: E.onboarding,
    onSuccess: () => {
      // the route guard reads `onboarded` straight away, so update it before refetching
      qc.setQueryData(qk.me, (old) => (old ? { ...old, onboarded: true } : old));
      return inv(qk.me, qk.topics, qk.daily);
    },
  });
}
export function useSetLevel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, level }) => E.setLevel(slug, level),
    // optimistic: the level picker saves on every click
    onMutate: async ({ slug, level }) => {
      await qc.cancelQueries({ queryKey: qk.topics });
      qc.setQueryData(qk.topics, (old) => old?.map((t) => (t.slug === slug ? { ...t, level } : t)));
    },
    // ask the server instead of restoring a snapshot: another level may have been saved meanwhile
    onError: () => qc.invalidateQueries({ queryKey: qk.topics }),
    onSettled: () => qc.invalidateQueries({ queryKey: qk.daily }),
  });
}
export function useUpdateMe() {
  const inv = useInvalidate();
  return useMutation({ mutationFn: E.updateMe, onSuccess: () => inv(qk.me) });
}
export const useOpenAttempt = () => useMutation({ mutationFn: ({ problemId, mode }) => E.openAttempt(problemId, mode) });
export const useRevealHint = () => useMutation({ mutationFn: ({ attemptId, level }) => E.revealHint(attemptId, level) });
export const useRunSample = () => useMutation({ mutationFn: ({ attemptId, code, language }) => E.runSample(attemptId, code, language) });
export function useSubmit() {
  const inv = useInvalidate();
  return useMutation({ mutationFn: ({ attemptId, code, language }) => E.submit(attemptId, code, language), onSuccess: () => { void inv(qk.me, qk.daily, ['problems'], ['problem'], qk.store, qk.revision); } }); // the verdict never waits for these
}
/**
 * The AI review of one submission: reads a saved one, and asks for one with send(id, explanation).
 * `draftId` is where the explanation was being written; a finished strict review clears it.
 */
export function useReview(id, draftId) {
  const qc = useQueryClient();
  const saved = useQuery({ queryKey: ['review', id], queryFn: () => E.review(id), enabled: !!id, retry: false, refetchInterval: (q) => (q.state.data?.status === 'running' ? 2500 : false) });
  const ask = useMutation({
    mutationFn: ({ id: submission, approach }) => E.requestReview(submission, approach),
    onSuccess: async (review, sent) => {
      await qc.cancelQueries({ queryKey: ['review', sent.id] }); // an older answer must not replace this one
      qc.setQueryData(['review', sent.id], review);
      if (review.ai && !review.held) drafts.clear(draftId, APPROACH_DRAFT);
    },
    onError: (_, sent) => qc.invalidateQueries({ queryKey: ['review', sent.id] }), // after a lost connection the server may still finish it
  });
  const mine = !!id && ask.variables?.id === id;
  return {
    data: saved.data ?? null,
    loading: !!id && saved.isPending,
    busy: (mine && ask.isPending) || saved.data?.status === 'running',
    error: mine ? ask.error : null,
    send: (submission, approach) => ask.mutate({ id: submission, approach }),
  };
}
export const useReflection = () => useMutation({ mutationFn: ({ attemptId, text }) => E.reflection(attemptId, text) });
export const usePatternHints = (id, enabled) => useQuery({ queryKey: ['pattern-hints', id], queryFn: () => E.patternHints(id), enabled, staleTime: Infinity, retry: false });
export const useForgotPassword = () => useMutation({ mutationFn: (email) => E.forgotPassword(email) });
export const useResetPassword = () => useMutation({ mutationFn: ({ token, password }) => E.resetPassword(token, password) });
export const useExportData = () => useMutation({ mutationFn: () => E.exportData() });
export const useReport = () => useMutation({ mutationFn: ({ problemId, ...payload }) => E.report(problemId, payload) });
export function useUnlockAttempt() {
  const inv = useInvalidate();
  return useMutation({ mutationFn: (attemptId) => E.unlockAttempt(attemptId), onSuccess: () => inv(qk.me) });
}
export const useQuickCheck = () => useMutation({ mutationFn: ({ attemptId, answer }) => E.quickCheck(attemptId, answer) });
export const useDryRun = () => useMutation({ mutationFn: ({ attemptId, input }) => E.dryRun(attemptId, input) });
export const useVideoCheck = () => useMutation({ mutationFn: ({ topic, answers }) => E.videoCheck(topic, answers) });
export const useSubmitAssessment = () => useMutation({ mutationFn: ({ trackId, answers }) => E.submitAssessment(trackId, answers) });
export function usePurchase() {
  const qc = useQueryClient();
  const inv = useInvalidate();
  return useMutation({
    mutationFn: (itemId) => E.purchase(itemId),
    onSuccess: (res, itemId) => {
      // the answer already says what changed; the rest (coin history, balance) catches up behind it
      qc.setQueryData(qk.store, (s) => s && { ...s, coins: res?.coins ?? s.coins, themes: s.themes.map((t) => (t.id === itemId ? { ...t, owned: true } : t)) });
      inv(qk.me, qk.store);
    },
  });
}
/** Marks a theme as the one that is on, everywhere the page remembers it. */
export function useShowApplied() {
  const qc = useQueryClient();
  return (slug) => {
    qc.cancelQueries({ queryKey: qk.store }); // an answer from before this choice must not undo it
    qc.setQueryData(qk.store, (s) => s && { ...s, themes: s.themes.map((t) => ({ ...t, applied: t.id === slug })) });
    qc.setQueriesData({ queryKey: ['active-theme'] }, (d) => d && { ...d, activeTheme: slug });
  };
}
/** Saves the chosen theme to the account. Saves wait for each other, so the last choice wins. */
export function useApplyTheme() {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ['apply-theme'],
    scope: { id: 'apply-theme' },
    mutationFn: (slug) => E.applyTheme(slug),
    onSettled: () => { if (qc.isMutating({ mutationKey: ['apply-theme'] }) <= 1) qc.invalidateQueries({ queryKey: qk.store }); },
  });
}
export const useCreateOrder = () => useMutation({ mutationFn: ({ packId, method }) => E.createOrder(packId, method) });
export const useVerifyCollege = () => useMutation({ mutationFn: (email) => E.verifyCollege(email) });
