import { useProblems } from '@/api/hooks';

/** The next problem you have not solved: same topic first, then anything. */
export function useNextProblem(p, enabled) {
  const same = useProblems({ topic: p?.topic.name, status: 'todo', page: 1, limit: 5 }, { enabled: enabled && !!p, placeholderData: undefined });
  const any = useProblems({ status: 'todo', page: 1, limit: 5 }, { enabled, placeholderData: undefined });
  const other = (q) => q.data?.items.find((x) => x.id !== p?.id && x.kind !== 'sql');
  return other(same) ?? (same.isPending ? undefined : other(any));
}
