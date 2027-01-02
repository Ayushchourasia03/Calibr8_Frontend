import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Card, CardHead, RichText, Tag } from '@/components/ui';
import { cn } from '@/lib/utils';

/**
 * A few questions on the lesson, answered on the spot. `onPass` runs once all of them are right.
 * `answered` (indexes) were right on an earlier visit; `onRight` hears about each new one.
 */
export function LessonCheck({ questions, passed, onPass, answered = [], onRight }) {
  const [tried, setTried] = useState(() => Object.fromEntries(answered.map((i) => [i, [questions[i].right]]))); // { [question]: options tried so far }
  const right = questions.filter((q, i) => tried[i]?.includes(q.right)).length;
  const all = right === questions.length;
  useEffect(() => {
    if (all && !passed) onPass();
  }, [all, passed, onPass]);
  return (
    <Card id="check" className="scroll-mt-24">
      <CardHead title="Check yourself" sub={`${questions.length} quick questions. Get them all right and this lesson is ticked off.`}>
        {(passed || right > 0) && <Tag tone={passed ? 'ok' : 'default'}>{passed ? <><Check size={13} aria-hidden="true" /> Lesson done</> : `${right} of ${questions.length} right`}</Tag>}
      </CardHead>
      <div className="mt-5 grid gap-4">
        {questions.map((q, i) => {
          const mine = tried[i] ?? [];
          const solved = mine.includes(q.right);
          return (
            <fieldset key={q.question} className="m-0 min-w-0 border-0 p-0">
              <legend className="mb-2.5 font-semibold">{i + 1}. <RichText text={q.question} /></legend>
              <div className={cn('grid gap-2', q.options.length === 3 ? '@min-[620px]:grid-cols-3' : '@min-[620px]:grid-cols-2')}>
                {q.options.map((o, oi) => {
                  const state = !mine.includes(oi) ? null : oi === q.right ? 'right' : 'wrong';
                  return (
                    <button key={o} type="button" disabled={solved || state === 'wrong'} onClick={() => { setTried((t) => ({ ...t, [i]: [...(t[i] ?? []), oi] })); if (oi === q.right) onRight?.(i); }} className={cn('flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3.5 py-2.5 text-left text-[14px] transition-colors disabled:cursor-default', state === 'right' ? 'border-success bg-success-bg' : state === 'wrong' ? 'border-danger bg-danger-bg' : solved ? 'border-line opacity-55' : 'border-line-strong bg-card-2 hover:border-accent')}>
                      <span className="min-w-0 grow"><RichText text={o} /></span>
                      {state === 'right' && <Check size={16} role="img" aria-label="Right" className="shrink-0 text-success" />}
                      {state === 'wrong' && <X size={16} role="img" aria-label="Not this one" className="shrink-0 text-danger" />}
                    </button>
                  );
                })}
              </div>
              <p aria-live="polite" className="m-0 mt-2 min-h-5 text-[13px] text-muted">{solved ? <RichText text={q.why} /> : mine.length > 0 ? 'Not this one. Try another.' : ''}</p>
            </fieldset>
          );
        })}
      </div>
    </Card>
  );
}
