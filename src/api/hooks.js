import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { endpoints as E } from './endpoints';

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
  library: ['library'],
  algorithms: ['algorithms'],
  algorithm: (s) => ['algorithm', s],
  video: (t) => ['video', t],
  tracks: ['tracks'],
  track: (id) => ['track', id],
  assessment: (id) => ['assessment', id],
  rankings: (q) => ['rankings', q],
  profile: (h) => ['profile', h],
  store: ['store'],
};

// ---- reads ----
export const useMe = () => useQuery({ queryKey: qk.me, queryFn: E.me, staleTime: 60_000 });
export const useTopics = () => useQuery({ queryKey: qk.topics, queryFn: E.topics });
export const useDaily = () => useQuery({ queryKey: qk.daily, queryFn: E.daily });
export const useRevision = () => useQuery({ queryKey: qk.revision, queryFn: E.revision });
export const useProblems = (q) => useQuery({ queryKey: qk.problems(q), queryFn: () => E.problems(q), placeholderData: (prev) => prev });
export const useProblem = (id) => useQuery({ queryKey: qk.problem(id), queryFn: () => E.problem(id), enabled: !!id });
export const useSqlProblem = (id) => useQuery({ queryKey: qk.sql(id), queryFn: () => E.sqlProblem(id), enabled: !!id });
export const usePractice = () => useQuery({ queryKey: qk.practice, queryFn: E.practice });
export const useLibrary = () => useQuery({ queryKey: qk.library, queryFn: E.library });
export const useAlgorithms = () => useQuery({ queryKey: qk.algorithms, queryFn: E.algorithms, staleTime: Infinity });
export const useAlgorithm = (s) => useQuery({ queryKey: qk.algorithm(s), queryFn: () => E.algorithm(s), staleTime: Infinity });
export const useVideo = (t) => useQuery({ queryKey: qk.video(t), queryFn: () => E.video(t) });
export const useTracks = () => useQuery({ queryKey: qk.tracks, queryFn: E.tracks });
export const useTrack = (id) => useQuery({ queryKey: qk.track(id), queryFn: () => E.track(id) });
export const useAssessment = (id) => useQuery({ queryKey: qk.assessment(id), queryFn: () => E.assessment(id) });
export const useRankings = (q) => useQuery({ queryKey: qk.rankings(q), queryFn: () => E.rankings(q), placeholderData: (prev) => prev });
export const useProfile = (h = 'me') => useQuery({ queryKey: qk.profile(h), queryFn: () => E.profile(h) });
export const useSubmission = (id, initialData) => useQuery({ queryKey: ['submission', id], queryFn: () => E.submission(id), initialData, enabled: !!id });
export const useStore = () => useQuery({ queryKey: qk.store, queryFn: E.store });

// ---- writes ----
function useInvalidate() {
  const qc = useQueryClient();
  // returning the promise makes mutations wait for the refetch before navigating on
  return (...keys) => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: k })));
}

export function useRequestCode() {
  return useMutation({ mutationFn: ({ email }) => E.requestCode(email) });
}
export function useVerifyCode() {
  const inv = useInvalidate();
  return useMutation({ mutationFn: ({ email, code }) => E.verifyCode(email, code), onSuccess: () => inv(qk.me) });
}
export function useLogout() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: E.logout, onSuccess: () => qc.clear() });
}
export function useOnboarding() {
  const qc = useQueryClient();
  const inv = useInvalidate();
  return useMutation({
    mutationFn: E.onboarding,
    onSuccess: () => {
      // the route guard reads `onboarded` straight away, so update it before refetching
      qc.setQueryData(qk.me, (old) => (old ? { ...old, onboarded: true } : old));
      return inv(qk.topics, qk.daily);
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
      const prev = qc.getQueryData(qk.topics);
      qc.setQueryData(qk.topics, (old) => old?.map((t) => (t.slug === slug ? { ...t, level } : t)));
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(qk.topics, ctx?.prev),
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
  return useMutation({ mutationFn: ({ attemptId, code, language }) => E.submit(attemptId, code, language), onSuccess: () => inv(qk.me, qk.daily) });
}
export const useReflection = () => useMutation({ mutationFn: ({ attemptId, text }) => E.reflection(attemptId, text) });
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
  const inv = useInvalidate();
  return useMutation({ mutationFn: (itemId) => E.purchase(itemId), onSuccess: () => inv(qk.me, qk.store) });
}
export const useCreateOrder = () => useMutation({ mutationFn: ({ packId, method }) => E.createOrder(packId, method) });
export const useVerifyCollege = () => useMutation({ mutationFn: (email) => E.verifyCollege(email) });
