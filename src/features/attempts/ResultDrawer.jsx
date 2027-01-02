import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, BookOpen, Check, ChevronDown, ChevronUp, Clock, Coins, Cpu, FlaskConical, Flame, Gem, MemoryStick, PenLine, Share2, Sparkles, Terminal, X, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

/*
 * The results drawer under the editor: sample test cases before you run, then the
 * outcome of Run or Submit in place. An accepted submit celebrates right here,
 * so you never leave the page you were coding on.
 */

const TIER_NAMES = ['Brute force', 'Better', 'Optimal'];

const Label = ({ children, className }) => <span className={cn('block font-sans text-[10.5px] font-bold tracking-[0.08em] text-subtle uppercase', className)}>{children}</span>;

function Block({ label, children, tone, className }) {
  return (
    <div className={cn('min-w-0', className)}>
      <Label className="mb-1.5">{label}</Label>
      <pre
        className={cn(
          'm-0 max-h-48 overflow-auto rounded-[10px] border bg-card-2 px-3 py-2.5 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap text-fg',
          tone === 'ok' ? 'border-success/40' : tone === 'bad' ? 'border-danger/45 bg-danger-bg' : 'border-line',
        )}
      >
        {children === '' || children == null ? <span className="text-subtle">(empty)</span> : children}
      </pre>
    </div>
  );
}

/** Clickable chips, one per case: green tick or red cross. */
function CaseChips({ cases, active, onPick }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Test cases">
      {cases.map((c, i) => {
        const on = i === active;
        const state = c.passed == null ? null : c.passed ? 'ok' : 'bad';
        return (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onPick(i)}
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[9px] border px-3 text-[12.5px] font-semibold transition-colors',
              on ? 'border-line-strong bg-fill-2 text-fg' : 'border-transparent text-muted hover:bg-fill hover:text-fg',
            )}
          >
            {state && <span className={cn('size-1.5 rounded-full', state === 'ok' ? 'bg-success' : 'bg-danger')} aria-hidden="true" />}
            Case {i + 1}
            <span className="sr-only">{state === 'ok' ? 'passed' : state === 'bad' ? 'failed' : ''}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Big verdict line used by every result. */
function Verdict({ tone, title, sub, meta }) {
  return (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
      <h3 className={cn('m-0 text-[22px] leading-none font-bold tracking-[-0.02em]', tone === 'ok' ? 'text-success' : tone === 'bad' ? 'text-danger' : 'text-fg')}>{title}</h3>
      {sub && <span className="text-[13px] text-muted">{sub}</span>}
      {meta?.length > 0 && (
        <span className="ml-auto flex flex-wrap gap-1.5">
          {meta.map(([Icon, text]) => (
            <span key={text} className="inline-flex h-7 items-center gap-1.5 rounded-pill border border-line bg-fill px-2.5 text-[12px] text-muted tabular-nums">
              <Icon size={13} aria-hidden="true" />
              {text}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

/** Three segments: which test tiers the code cleared. */
export function TierPips({ tier, failedAt }) {
  return (
    <ol className="m-0 grid list-none grid-cols-3 gap-1.5 p-0" aria-label={`Cleared ${tier} of 3 tiers`}>
      {TIER_NAMES.map((name, i) => {
        const done = i < tier;
        const failed = failedAt === i + 1;
        return (
          <li key={name} className="min-w-0">
            <span className={cn('block h-1.5 rounded-full', done ? 'bg-success' : failed ? 'bg-danger' : 'bg-fill-2')} />
            <span className={cn('mt-1.5 flex items-center gap-1 truncate text-[11.5px]', done ? 'font-semibold text-fg' : failed ? 'font-semibold text-danger' : 'text-subtle')}>
              {done ? <Check size={12} strokeWidth={3} className="text-success" aria-hidden="true" /> : failed ? <X size={12} strokeWidth={3} aria-hidden="true" /> : null}
              Tier {i + 1} · {name}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function SampleCases({ samples }) {
  const [active, setActive] = useState(0);
  if (!samples?.length) return <p className="m-0 text-[13px] text-muted">This problem has no sample tests.</p>;
  const c = samples[Math.min(active, samples.length - 1)];
  return (
    <div className="grid gap-3">
      <CaseChips cases={samples.map(() => ({ passed: null }))} active={active} onPick={setActive} />
      <Block label="Input">{c.input}</Block>
      <Block label="Expected output">{c.output}</Block>
    </div>
  );
}

function RunResult({ data }) {
  const cases = data.cases ?? [];
  const firstFail = cases.findIndex((c) => !c.passed);
  const [active, setActive] = useState(firstFail >= 0 ? firstFail : 0);
  useEffect(() => setActive(firstFail >= 0 ? firstFail : 0), [data]); // eslint-disable-line react-hooks/exhaustive-deps
  const c = cases[active];
  const slowest = Math.max(0, ...cases.map((x) => x.timeMs ?? 0));
  return (
    <div className="grid gap-4">
      <Verdict
        tone={data.passed ? 'ok' : 'bad'}
        title={data.verdict}
        sub={data.totalCount ? `${data.passedCount ?? 0} / ${data.totalCount} sample tests passed` : undefined}
        meta={slowest ? [[Clock, `${slowest} ms`]] : []}
      />
      {cases.length > 0 && (
        <>
          <CaseChips cases={cases} active={active} onPick={setActive} />
          {c && (
            <div className="grid gap-3">
              <Block label="Input">{c.input}</Block>
              <div className="grid gap-3 md:grid-cols-2">
                <Block label="Expected">{c.expected}</Block>
                <Block label="Your output" tone={c.passed ? 'ok' : 'bad'}>{c.actual}</Block>
              </div>
              {c.error && <Block label="Error" tone="bad">{c.error}</Block>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function FailedSubmit({ sub }) {
  const meta = [sub.time && [Clock, sub.time], sub.memoryKb && [MemoryStick, `${Math.round(sub.memoryKb / 1024)} MB`]].filter(Boolean);
  return (
    <div className="grid gap-4">
      <Verdict tone="bad" title={sub.verdictLabel} sub={sub.totalCount ? `${sub.passedCount ?? 0} of ${sub.totalCount} tests passed` : undefined} meta={meta} />
      <TierPips tier={sub.tier} failedAt={sub.tier < 3 ? sub.tier + 1 : null} />
      <p className="m-0 text-[13px] text-muted">
        {sub.tier > 0 ? `Your code cleared Tier ${sub.tier}. ` : ''}
        {sub.failure?.message ?? (sub.rawVerdict === 'TIME_LIMIT_EXCEEDED' ? 'The bigger tests ran out of time. A faster idea is needed for the next tier.' : 'Fix it and submit again. Only your best result counts.')}
      </p>
      {sub.failure?.error && <Block label="Error output" tone="bad">{sub.failure.error}</Block>}
      {sub.firstFailingCase && <Block label="First failing case">{sub.firstFailingCase}</Block>}
    </div>
  );
}

function AcceptedSubmit({ sub, problemId, hasSolution, onSolution, onApproach, next }) {
  const chips = [
    [Sparkles, sub.points ? `+${sub.points} points` : sub.alreadySolved ? 'Solved again' : '+0 points', true],
    sub.coins > 0 && [Coins, `+${sub.coins} coins`],
    sub.stats?.rating != null && [Gem, `Rating ${sub.stats.rating}`],
    sub.stats?.streak != null && [Flame, `${sub.stats.streak} day streak`],
    sub.time && [Clock, sub.time],
    sub.memoryKb && [MemoryStick, `${Math.round(sub.memoryKb / 1024)} MB`],
  ].filter(Boolean);
  return (
    <div className="accept-panel relative overflow-hidden rounded-[14px] border border-success/35 p-4" role="status">
      <div className="relative flex flex-wrap items-center gap-3.5">
        <span className="accept-check grid size-11 shrink-0 place-items-center rounded-full bg-success text-on-success">
          <Check size={22} strokeWidth={3} aria-hidden="true" />
        </span>
        <div className="min-w-0 grow">
          <h3 className="m-0 text-[22px] leading-tight font-bold tracking-[-0.02em] text-success">Accepted</h3>
          <p className="m-0 text-[13px] text-muted">
            All three tiers cleared{sub.totalCount ? ` · ${sub.passedCount}/${sub.totalCount} tests` : ''} · {sub.mode === 'strict' ? 'Strict' : 'Relaxed'}
            {sub.alreadySolved && ' · points count only on your first solve'}
          </p>
        </div>
      </div>

      <div className="relative mt-4 flex flex-wrap gap-1.5">
        {chips.map(([Icon, text, strong]) => (
          <span key={text} className={cn('inline-flex h-8 items-center gap-1.5 rounded-pill border px-3 text-[12.5px] tabular-nums', strong ? 'border-success/40 bg-success-bg font-bold text-success' : 'border-line bg-card-2 text-fg')}>
            <Icon size={14} aria-hidden="true" />
            {text}
          </span>
        ))}
      </div>

      <div className="relative mt-4"><TierPips tier={3} /></div>

      {sub.complexity && (
        <div className="relative mt-4 grid grid-cols-2 gap-2">
          {[['Time', sub.complexity.time], ['Space', sub.complexity.space]].map(([k, v]) => (
            <div key={k} className="rounded-[10px] border border-line bg-card-2 px-3 py-2">
              <Label>{k} complexity</Label>
              <b className="font-mono text-[17px]">{v?.bestEstimate ?? '—'}</b>
            </div>
          ))}
        </div>
      )}

      {sub.dailyReward?.granted && <p className="relative mt-3 mb-0 text-[13px] font-semibold text-success">Today's daily problem: +{sub.dailyReward.coins} coins and your streak moved up.</p>}

      <div className="relative mt-4 flex flex-wrap gap-2">
        <Link to={next ? `/solve/${next.id}` : '/problems'} className="inline-flex h-9 max-w-full items-center gap-1.5 rounded-pill bg-grad px-4 text-[13px] font-semibold text-on-accent no-underline shadow-btn"><Zap size={15} className="shrink-0" aria-hidden="true" /><span className="truncate">{next ? `Next: ${next.title}` : 'Pick another problem'}</span></Link>
        {next && <Link to="/problems" className="inline-flex h-9 items-center rounded-pill border border-line-strong bg-card-2 px-4 text-[13px] font-semibold text-fg no-underline hover:border-accent">All problems</Link>}
        <button type="button" onClick={onApproach} className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-pill border border-line-strong bg-card-2 px-4 text-[13px] font-semibold text-fg hover:border-accent"><PenLine size={15} aria-hidden="true" />Explain your approach</button>
        {hasSolution && (
          <button type="button" onClick={onSolution} className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-pill border border-line-strong bg-card-2 px-4 text-[13px] font-semibold text-fg hover:border-accent"><BookOpen size={15} aria-hidden="true" />Read the solution</button>
        )}
        <Link to={`/problems/${problemId}/result?s=${encodeURIComponent(sub.id ?? '')}`} state={{ submission: sub }} className="inline-flex h-9 items-center gap-1.5 rounded-pill border border-line-strong bg-card-2 px-4 text-[13px] font-semibold text-fg no-underline hover:border-accent">Full report</Link>
        <Link to="/profile#share" className="inline-flex h-9 items-center gap-1.5 rounded-pill px-3 text-[13px] font-semibold text-muted no-underline hover:text-fg"><Share2 size={15} aria-hidden="true" />Share</Link>
      </div>
    </div>
  );
}

function Judging({ submitting }) {
  return (
    <div className="grid gap-3" aria-live="polite">
      <div className="flex items-center gap-2.5 text-[14px] font-semibold">
        <span className="judge-spin size-4 rounded-full border-2 border-accent border-t-transparent" aria-hidden="true" />
        {submitting ? 'Judging your solution' : 'Running the sample tests'}
      </div>
      <span className="judge-bar block h-1 overflow-hidden rounded-full bg-fill-2" aria-hidden="true"><span /></span>
      <p className="m-0 text-[12.5px] text-muted">{submitting ? 'Tiers run in order: small tests first, then bigger ones. Faster ideas reach further.' : 'Only the sample cases run here. Submit to be judged on every tier.'}</p>
    </div>
  );
}

/**
 * view: 'tests' | 'result'. The drawer body scrolls; the header stays put.
 */
export function ResultDrawer({ p, problemId, view, setView, open, onToggle, run, submit, lastSubmit, onSolution, onApproach, signedIn, onSignIn, next, handle }) {
  const busy = run.isPending || submit.isPending;
  const error = run.error ?? submit.error;
  const status = busy ? 'busy' : error ? 'bad' : lastSubmit ? (lastSubmit.verdict === 'accepted' ? 'ok' : 'bad') : run.data ? (run.data.passed ? 'ok' : 'bad') : null;

  const tabBtn = (id, label, Icon) => (
    <button
      type="button"
      role="tab"
      aria-selected={open && view === id}
      onClick={() => (open && view === id ? onToggle(false) : (setView(id), onToggle(true)))}
      className={cn('inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[9px] px-2.5 text-[12.5px] font-semibold transition-colors', open && view === id ? 'bg-fill-2 text-fg' : 'text-muted hover:text-fg')}
    >
      <Icon size={14} aria-hidden="true" />
      {label}
      {id === 'result' && status && (
        <span className={cn('size-1.5 rounded-full', status === 'busy' ? 'animate-pulse bg-accent' : status === 'ok' ? 'bg-success' : 'bg-danger')} aria-hidden="true" />
      )}
    </button>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      {handle}
      <div className="flex shrink-0 items-center gap-1 border-b border-line px-2 py-1.5" role="tablist" aria-label="Console">
        {tabBtn('tests', 'Test cases', FlaskConical)}
        {tabBtn('result', 'Result', Terminal)}
        <span className="grow" />
        <button type="button" onClick={() => onToggle(!open)} className="grid size-8 cursor-pointer place-items-center rounded-[9px] text-muted hover:bg-fill hover:text-fg" aria-label={open ? 'Collapse console' : 'Expand console'} aria-expanded={open}>
          {open ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronUp size={16} aria-hidden="true" />}
        </button>
      </div>
      {open && (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3.5">
          {view === 'tests' ? (
            <SampleCases samples={p.samples} />
          ) : busy ? (
            <Judging submitting={submit.isPending} />
          ) : error ? (
            <div className="grid gap-2">
              <Verdict tone="bad" title={error.status === 0 ? 'Could not reach the judge' : 'Something failed'} />
              <p className="m-0 flex items-start gap-2 text-[13px] text-muted"><AlertTriangle size={15} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />{error.message}</p>
            </div>
          ) : lastSubmit ? (
            lastSubmit.verdict === 'accepted' ? (
              <AcceptedSubmit sub={lastSubmit} problemId={problemId} hasSolution={p.explanation?.length > 0} onSolution={onSolution} onApproach={onApproach} next={next} />
            ) : (
              <FailedSubmit sub={lastSubmit} />
            )
          ) : run.data ? (
            <RunResult data={run.data} />
          ) : (
            <div className="grid place-items-center gap-2 py-6 text-center">
              <span className="grid size-10 place-items-center rounded-full bg-fill text-subtle"><Cpu size={18} aria-hidden="true" /></span>
              <p className="m-0 text-[13px] text-muted">{signedIn ? <>Run the samples or submit, and the result shows up here.</> : <>Sign in to run and submit. Results show up here.</>}</p>
              {!signedIn && <button type="button" onClick={onSignIn} className="cursor-pointer text-[13px] font-semibold text-accent-text underline underline-offset-2">Sign in</button>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
