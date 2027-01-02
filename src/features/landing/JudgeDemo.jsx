import { useEffect, useState } from 'react';
import { ArrowRight, Check, Clock, RotateCcw } from 'lucide-react';
import { CodeView } from '@/components/ui';
import { cn } from '@/lib/utils';

/*
 * The hero demo: one problem, three correct ideas, and how far each gets through the judge.
 * It mirrors the real rules: tiers run in order, judging stops at the first failure, and only
 * a solution that clears every tier earns points.
 */

const CELLS = 10;
const TIERS = [['Tier 1', 'Small inputs'], ['Tier 2', 'Medium inputs'], ['Tier 3', 'Large inputs']];

const IDEAS = [
  {
    id: 'brute',
    name: 'Brute force',
    cost: 'O(n²)',
    note: 'Check every pair.',
    cleared: 1,
    passedNext: 3,
    code: `def pair_sum(nums, target):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] + nums[j] == target:
                return [i, j]`,
  },
  {
    id: 'better',
    name: 'Better',
    cost: 'O(n log n)',
    note: 'Sort, then close in from both ends.',
    cleared: 2,
    passedNext: 4,
    code: `def pair_sum(nums, target):
    order = sorted(range(len(nums)), key=nums.__getitem__)
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        total = nums[order[lo]] + nums[order[hi]]
        if total == target:
            return [order[lo], order[hi]]
        if total < target: lo += 1
        else: hi -= 1`,
  },
  {
    id: 'optimal',
    name: 'Optimal',
    cost: 'O(n)',
    note: 'Remember what you have already seen.',
    cleared: 3,
    passedNext: 0,
    code: `def pair_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i`,
  },
];

/** State of one test cell: passed, the one that timed out, or never run. */
function cellState(idea, tier, cell) {
  if (tier < idea.cleared) return 'pass';
  if (tier > idea.cleared) return 'idle';
  if (cell < idea.passedNext) return 'pass';
  return cell === idea.passedNext ? 'fail' : 'idle';
}

/** `play` starts the loop (after the intro). It stops for good once the visitor picks an idea. */
export function JudgeDemo({ auto: play = true }) {
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!play || !auto || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setTimeout(() => setAt((i) => (i + 1) % IDEAS.length), 4200);
    return () => clearTimeout(id);
  }, [play, auto, at]);
  const choose = (i) => { setAuto(false); setAt(i); };
  const idea = IDEAS[at];
  const accepted = idea.cleared === TIERS.length;
  return (
    <section aria-label="Example of how a solution is judged" className="flex h-full min-w-0 flex-col">
      <div role="group" aria-label="Choose a solution" className="grid grid-cols-3 border-b border-line">
        {IDEAS.map((x, i) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={i === at}
            onClick={() => choose(i)}
            className={cn(
              'relative cursor-pointer border-r border-line px-5 py-2.5 text-left transition-colors last:border-r-0 max-sm:px-3',
              i === at ? 'bg-fill-2 text-fg' : 'text-muted hover:bg-fill hover:text-fg',
            )}
          >
            <b className="block text-[14px]">{x.name}</b>
            <span className="font-mono text-[12px]">{x.cost}</span>
            {i === at && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-fill-2"><i key={`${at}-${auto}`} className={cn('block h-full origin-left bg-accent', auto && play && 'jd-timer')} /></span>}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 sm:grid-cols-[1.1fr_1fr]">
      <CodeView key={idea.id} code={idea.code} lang="python" label={`${idea.name} solution in Python`} className="jd-code rounded-none border-0 text-[12px]! max-sm:h-[210px]" />

      <div className="flex min-w-0 flex-col justify-center border-line px-5 py-4 max-sm:border-t sm:border-l">
        <ol key={idea.id} className="m-0 grid list-none gap-4 p-0 max-sm:gap-2">
          {TIERS.map(([name, size], t) => (
            <li key={name} className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-3">
              <span className="text-[13px] leading-tight"><b>{name}</b><span className="block text-[12px] text-muted">{size}</span></span>
              <span aria-hidden="true" className="grid grid-cols-10 gap-1">
                {Array.from({ length: CELLS }, (_, c) => (
                  <i key={c} className={cn('jd-cell h-6 rounded-[5px]', `is-${cellState(idea, t, c)}`)} style={{ '--i': t * CELLS + c }} />
                ))}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex min-h-[92px] content-start max-sm:mt-3 flex-wrap items-center justify-between gap-3">
          <p role={auto ? undefined : 'status'} className="m-0 text-[13.5px]">
            <b className={cn('flex items-center gap-1.5', accepted ? 'text-success' : 'text-danger')}>
              {accepted ? <Check size={15} strokeWidth={3} aria-hidden="true" /> : <Clock size={15} aria-hidden="true" />}
              {accepted ? 'Accepted. Full reward' : `Too slow at tier ${idea.cleared + 1}`}
            </b>
            <span className="text-muted">{idea.note}</span>
          </p>
          <button type="button" onClick={() => choose((at + 1) % IDEAS.length)} className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-pill border border-line-strong px-4 text-[13px] font-semibold transition-colors hover:bg-fill">
            {accepted ? <><RotateCcw size={14} aria-hidden="true" /> Start again</> : <>Try a faster idea <ArrowRight size={14} aria-hidden="true" /></>}
          </button>
        </div>
      </div>
      </div>
    </section>
  );
}
