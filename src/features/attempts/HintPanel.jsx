import { useState } from 'react';
import { usePatternHints } from '@/api/hooks';
import { Button, Skeleton, Tag } from '@/components/ui';

/**
 * Hints for the pattern behind the problem, opened one at a time so you can stop at the smallest
 * push that helps. They are free: they explain the pattern, not this problem's answer.
 */
export function PatternHints({ problemId, fallback }) {
  const q = usePatternHints(problemId, true);
  const [open, setOpen] = useState(0);
  if (q.isPending) return <Skeleton className="h-40" />;
  if (q.isError || !q.data?.hints?.length) return fallback;
  const { pattern, hints } = q.data;
  return (
    <div className="grid gap-3 text-[14px]">
      <p className="m-0 text-[13px] text-muted">Free hints for the pattern behind this problem. Open one, try again, and only then open the next.</p>
      <ol className="m-0 grid list-none gap-2 p-0">
        {hints.map((h) => (
          <li key={h.level} className="rounded-md border border-line bg-card px-4 py-3">
            <div className="flex items-center gap-3">
              <Tag>{h.level}</Tag><b className="grow">{h.name}{h.level === 2 && open >= 2 ? `: ${pattern}` : ''}</b>
              {open < h.level && <Button size="sm" variant="soft" disabled={h.level > open + 1} onClick={() => setOpen(h.level)}>Show</Button>}
            </div>
            <div role="status">{open >= h.level && <p className="m-0 mt-2 text-muted">{h.text}</p>}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}
