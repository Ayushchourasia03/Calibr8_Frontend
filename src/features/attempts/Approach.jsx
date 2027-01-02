import { Check, Circle, Clock, PenLine, ShieldCheck } from 'lucide-react';
import { APPROACH_MAX, APPROACH_MIN, APPROACH_PARTS, approachLength, approachReady } from '@/lib/approach';
import { cn } from '@/lib/utils';
import { Banner, Button, Ring, Skeleton, TextArea } from '@/components/ui';

/** One box to explain the whole solution, with a live reminder of the four things to cover. */
export function ApproachField({ value, onChange, rows = 6, readOnly, error, id = 'approach', ref }) {
  const length = approachLength(value);
  return (
    <div>
      <label htmlFor={id} className="sr-only">Explain your approach</label>
      <TextArea
        ref={ref} id={id} rows={rows} readOnly={readOnly} maxLength={APPROACH_MAX} value={value} onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error || undefined} aria-describedby={`${id}-help`} className={cn('text-[14px] leading-relaxed', error && 'border-danger')}
        placeholder="In your own words: the idea and why it works, what the code does step by step, what could break it, and how fast it is."
      />
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <ul aria-label="What to cover" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {APPROACH_PARTS.map(({ id: part, label, ask, found }) => {
            const on = found(value);
            return (
              <li key={part} title={ask} className={cn('inline-flex h-7 items-center gap-1.5 rounded-pill border px-2.5 text-[12px] font-semibold transition-colors', on ? 'border-success/45 bg-success-bg text-success' : 'border-line bg-fill text-muted')}>
                {on ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : <Circle size={11} aria-hidden="true" />}{label}<span className="sr-only">{on ? ': mentioned' : ': not yet'}</span>
              </li>
            );
          })}
        </ul>
        <span id={`${id}-help`} className={cn('ml-auto text-[12px] tabular-nums', error ? 'font-semibold text-danger' : 'text-subtle')} role={error ? 'alert' : undefined}>
          {error || (length < APPROACH_MIN ? `${length} of ${APPROACH_MIN} characters` : 'Saved on this device')}
        </span>
      </div>
    </div>
  );
}

const AI_LEVEL = {
  own: ['Looks like your own work', 'text-success'],
  unsure: ['Hard to tell', 'text-warn'],
  likely: ['Looks AI-written', 'text-danger'],
};
const ringColor = (score) => (score >= 60 ? '[--accent:var(--success)]' : score >= 40 ? '[--accent:var(--warn)]' : '[--accent:var(--danger)]');
const approachVerdict = (score) => (score >= 80 ? 'Clear and complete' : score >= 60 ? 'Good, with a few gaps' : 'Needs more detail');

function ApproachScore({ approach, again }) {
  return (
    <section aria-label="Your approach" className="rounded-[14px] border border-line bg-card-2 p-4">
      <div className="flex items-center gap-4">
        <Ring value={approach.score / 100} size={74} stroke={7} className={ringColor(approach.score)}>{approach.score}</Ring>
        <div className="min-w-0">
          <span className="text-[13px] text-muted">Your approach</span>
          <b className="block text-[17px] leading-snug">{approachVerdict(approach.score)}</b>
        </div>
      </div>
      <dl className="mt-4 mb-0 grid gap-2">
        {APPROACH_PARTS.map(({ id, label }) => (
          <div key={id} className="grid grid-cols-[86px_1fr] items-center gap-2.5 text-[13px]">
            <dt className="text-muted">{label}</dt>
            <dd className="m-0 flex items-center gap-2.5">
              <span aria-hidden="true" className="h-1.5 grow overflow-hidden rounded-full bg-fill-2"><i className={cn('block h-full rounded-full', approach.parts[id] >= 18 ? 'bg-success' : approach.parts[id] >= 10 ? 'bg-warn' : 'bg-danger')} style={{ width: `${approach.parts[id] * 4}%` }} /></span>
              <span className="w-9 text-right tabular-nums">{approach.parts[id]}/25</span>
            </dd>
          </div>
        ))}
      </dl>
      {!approach.matchesCode && <p className="mt-3 mb-0 text-[13px] font-semibold text-danger">Your explanation describes a different solution from the code you submitted.</p>}
      {approach.feedback && <p className="mt-3 mb-0 text-[14px]">{approach.feedback}</p>}
      {approach.missing.length > 0 && (
        <div className="mt-3 text-[13px]"><b>{again ? 'Add this' : 'Add next time'}</b><ul className="m-0 mt-1 list-disc space-y-1 pl-4.5 text-muted">{approach.missing.map((m) => <li key={m}>{m}</li>)}</ul></div>
      )}
    </section>
  );
}

function AiCheck({ ai }) {
  const [label, color] = AI_LEVEL[ai.level];
  return (
    <section aria-label="AI code check" className="flex flex-col rounded-[14px] border border-line bg-card-2 p-4">
      <span className="text-[13px] text-muted">AI code check</span>
      <b className={cn('block text-[17px] leading-snug', color)}>{label}</b>
      <p className="mt-2.5 mb-0 flex items-baseline gap-2"><b className="text-[34px] leading-none tracking-[-0.04em] tabular-nums">{ai.score}%</b><span className="text-[13px] text-muted">likely AI-written</span></p>
      <div aria-hidden="true" className="ai-meter relative mt-4 h-2 rounded-full">
        <span className="absolute top-1/2 size-4.5 -translate-1/2 rounded-full border-[3px] border-card-solid bg-fg shadow-card" style={{ left: `${Math.min(97, Math.max(3, ai.score))}%` }} />
      </div>
      <div aria-hidden="true" className="mt-1.5 flex justify-between text-[11.5px] text-subtle"><span>Your own</span><span>AI</span></div>
      {ai.reasons.length > 0 && <ul className="m-0 mt-3 list-disc space-y-1 pl-4.5 text-[13px] text-muted">{ai.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
      <p className="mt-auto mb-0 pt-3 text-[12px] text-subtle">This is an estimate, not proof, and it can be wrong. It never takes points away.</p>
    </section>
  );
}

function Outcome({ review }) {
  if (!review.ai) return null;
  if (review.verified) return <Banner tone="success" icon={ShieldCheck}>Verified. You solved it in strict mode and explained it.</Banner>;
  if (!review.held) return null;
  return (
    <Banner tone="warn" icon={Clock}>
      Your points are safe. {review.triesLeft > 0
        ? <>Only the verified mark is waiting: explain how your code works in more detail to get it. {review.triesLeft === 1 ? 'This is your last try.' : `You have ${review.triesLeft} tries left.`}</>
        : 'This attempt does not get the verified mark. You can solve the question again in strict mode to earn it.'}
    </Banner>
  );
}

/**
 * The review of one submission, from nothing written yet to both scores.
 * `review` comes from useReview(submissionId).
 */
export function ApproachPanel({ submissionId, review, text, onText, strict, note }) {
  const { data, busy, loading, error, send } = review;
  if (busy) {
    return (
      <div role="status" className="grid gap-3 rounded-[14px] border border-line bg-card-2 p-4">
        <span className="flex items-center gap-2.5 text-[14px] font-semibold"><span className="judge-spin size-4 rounded-full border-2 border-accent border-t-transparent" aria-hidden="true" />{strict ? 'Reading your code and your explanation' : 'Reading your explanation'}</span>
        <span className="judge-bar block h-1 overflow-hidden rounded-full bg-fill-2" aria-hidden="true"><span /></span>
        <p className="m-0 text-[13px] text-muted">This can take up to a minute. You can leave this page; the review will be on your result page.</p>
      </div>
    );
  }
  if (loading) return <Skeleton className="h-28" />;
  const done = data?.status === 'done';
  const canWrite = !done || !strict || data.triesLeft > 0;
  return (
    <div className="grid gap-4">
      {done && <Outcome review={data} />}
      {done && <div className={cn('grid gap-3', data.ai && 'md:grid-cols-2')}><ApproachScore approach={data.approach} again={canWrite} />{data.ai && <AiCheck ai={data.ai} />}</div>}
      {error && <Banner tone="warn">{error.message} Your explanation is saved on this device, so you can ask again.</Banner>}
      {canWrite && (
        <div>
          <ApproachField value={text} onChange={onText} />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button size="sm" disabled={!submissionId || !approachReady(text)} onClick={() => send(submissionId, text)}><PenLine size={14} aria-hidden="true" /> {done ? 'Check it again' : 'Get feedback'}</Button>
            {note && <span className="min-w-0 flex-1 text-[12.5px] text-muted">{note}</span>}
          </div>
        </div>
      )}
      {!canWrite && data.explanation && <details className="text-[13px] text-muted"><summary className="cursor-pointer font-semibold text-fg">What you wrote</summary><p className="mt-2 mb-0 whitespace-pre-line">{data.explanation}</p></details>}
    </div>
  );
}
