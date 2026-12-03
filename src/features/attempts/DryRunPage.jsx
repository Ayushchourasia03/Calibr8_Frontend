import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import { ArrowLeft, Info, Pause, Play, RefreshCw, SkipBack, SkipForward, Terminal } from 'lucide-react';
import { useDryRun, useMe, useProblem } from '@/api/hooks';
import { cn } from '@/lib/utils';
import { useHotkey, useInterval } from '@/hooks';
import { Banner, Button, Card, CardHead, CodeView, OptionCard, PageHeader, PickDot, Tag } from '@/components/ui';

const INPUTS = [
  { id: 'sample', label: 'Sample input', cost: 20, note: 'readings = [4, 8, 5, 1, 7], k = 4' },
  { id: 'custom', label: 'Custom input', cost: 20, note: 'Use the input from your console' },
  { id: 'failing', label: 'First failing test', cost: 40, note: 'Reveals more, so it costs more' },
];

/** Picks a drawing from the shape of a traced value. Arrays get cells; the active window is highlighted. */
function ArrayDrawing({ name, values, window: win, maxIdx, minIdx, current }) {
  return (
    <Card>
      <div className="flex items-center justify-between"><b className="font-mono">{name}</b><span className="text-[13px] text-muted">window highlighted</span></div>
      <div className="mt-6 mb-6 flex flex-wrap gap-1.5" role="img" aria-label={`${name} = [${values.join(', ')}], window from index ${win[0]} to ${win[1]}`}>
        {values.map((v, i) => {
          const inWin = i >= win[0] && i <= win[1];
          const future = i > current;
          return (
            <span
              key={i}
              className={cn(
                'relative grid size-14 place-items-center rounded-[12px] border font-mono text-lg font-bold transition duration-300 max-sm:size-11 max-sm:text-[15px]',
                inWin ? 'border-accent bg-fill-2' : 'border-line-strong bg-card-2',
                future && 'opacity-35',
                i === current && 'ring-3 ring-accent-2/45',
              )}
            >
              {i === maxIdx && !future && <span className="absolute -top-4.5 font-sans text-[10px] font-bold tracking-wider text-danger">MAX</span>}
              {i === minIdx && i !== maxIdx && !future && <span className="absolute -top-4.5 font-sans text-[10px] font-bold tracking-wider text-success">MIN</span>}
              {v}
              <small className="absolute -bottom-5 font-mono text-[11px] font-medium text-subtle">[{i}]</small>
            </span>
          );
        })}
      </div>
    </Card>
  );
}

function Viewer({ trace, code }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const n = trace.steps.length;
  const s = trace.steps[i];
  const prev = trace.steps[i - 1];
  useInterval(() => (i < n - 1 ? setI(i + 1) : setPlaying(false)), playing ? 1100 : null);
  useHotkey('arrowright', () => setI((x) => Math.min(n - 1, x + 1)));
  useHotkey('arrowleft', () => setI((x) => Math.max(0, x - 1)));
  const a = s.arrays.a;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}><SkipBack size={14} aria-hidden="true" /> Previous</Button>
        <Button size="sm" onClick={() => (i === n - 1 ? (setI(0), setPlaying(true)) : setPlaying(!playing))}>
          {playing ? <><Pause size={14} aria-hidden="true" /> Pause</> : i === n - 1 ? <><RefreshCw size={14} aria-hidden="true" /> Replay</> : <><Play size={14} aria-hidden="true" /> Play</>}
        </Button>
        <Button size="sm" variant="ghost" disabled={i === n - 1} onClick={() => setI(i + 1)}>Next <SkipForward size={14} aria-hidden="true" /></Button>
        <label className="ml-2 flex grow items-center gap-3 text-[13px] text-muted">
          <span className="whitespace-nowrap" aria-live="polite">Step {i + 1} of {n}</span>
          <input type="range" min={0} max={n - 1} value={i} onChange={(e) => setI(Number(e.target.value))} className="w-full max-w-xs accent-accent" aria-label="Step" />
        </label>
        <span className="text-xs text-subtle">← → keys work too</span>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Card pad="sm">
          <div className="mb-2 flex items-center justify-between"><b>Your code</b><Tag>Line {s.line}</Tag></div>
          <CodeView code={code} current={s.line} label="Your code, current line highlighted" />
        </Card>
        <div className="flex flex-col gap-4">
          <ArrayDrawing name="readings" values={a} window={s.window} current={s.vars.r} maxIdx={s.deques.mx[0]} minIdx={s.deques.mn[0]} />
          <div className="grid gap-4 sm:grid-cols-2">
            {[['mx', 'Max deque (decreasing)'], ['mn', 'Min deque (increasing)']].map(([k, label]) => (
              <Card key={k} pad="sm">
                <b className="text-[13px]">{label}</b>
                <div className="mt-1.5 flex min-h-10 items-center gap-1 rounded-[10px] border border-dashed border-line-strong p-1.5">
                  {s.deques[k].map((idx) => <span key={idx} className="rounded-[8px] bg-fill-2 px-2.5 py-1 font-mono text-[13px] font-semibold">{a[idx]}<sub className="text-subtle">@{idx}</sub></span>)}
                </div>
              </Card>
            ))}
          </div>
          <Card pad="sm">
            <b className="text-[13px]">Variables</b>
            <div className="mt-1.5 grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-2">
              {Object.entries(s.vars).map(([k, v]) => {
                const changed = prev && prev.vars[k] !== v;
                return (
                  <div key={k} className={cn('rounded-[12px] border px-3 py-2', changed ? 'border-accent bg-fill-2' : 'border-line bg-card-2')}>
                    <div className="font-mono text-xs font-semibold text-muted">{k}</div>
                    <div className="font-mono text-lg font-bold">{v}</div>
                  </div>
                );
              })}
            </div>
          </Card>
          <Banner icon={Info}><b>Step {i + 1}.</b> {s.note}</Banner>
          <Card pad="sm"><b className="text-[13px]">Output so far</b><pre className="mt-1.5 rounded-md border border-line bg-code px-4 py-3 font-mono text-[13px] text-code-fg">{s.output}</pre></Card>
        </div>
      </div>
    </>
  );
}

export function DryRunPage() {
  const { problemId } = useParams();
  const { state } = useLocation();
  const p = useProblem(problemId).data;
  const me = useMe().data;
  const dry = useDryRun();
  const [input, setInput] = useState('sample');
  useEffect(() => { if (state?.autoRun) dry.mutate({ attemptId: state.attemptId, input }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const cost = INPUTS.find((x) => x.id === input).cost;
  const free = (me?.freeDryRuns ?? 0) > 0 && input !== 'failing';

  return (
    <>
      <PageHeader
        crumbs={[['Solve', `/solve/${problemId}`], ['Dry run']]}
        title="Dry run"
        lead="What your own code actually does, step by step. Built from a real execution trace, not a guess."
        actions={<Button variant="ghost" to={`/solve/${problemId}`} state={state}><ArrowLeft size={16} aria-hidden="true" /> Back to editor</Button>}
      />
      {!dry.data ? (
        <Card className="max-w-3xl">
          <CardHead title="Choose an input" sub="Relaxed mode only. If the trace fails, the cost is refunded automatically." />
          <fieldset className="grid gap-3 md:grid-cols-3">
            <legend className="sr-only">Input</legend>
            {INPUTS.map((x) => (
              <OptionCard key={x.id} name="dry-input" value={x.id} checked={input === x.id} onChange={setInput} className="p-4">
                <span className="flex items-center justify-between"><b>{x.label}</b><PickDot on={input === x.id} /></span>
                <span className="text-[13px] text-muted">{x.note}</span>
                <Tag className="mt-1 w-fit">{x.cost} coins</Tag>
              </OptionCard>
            ))}
          </fieldset>
          {dry.isError && <Banner tone="danger" className="mt-4">{dry.error.message}</Banner>}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13px] text-muted">{free ? `Uses 1 of your ${me.freeDryRuns} free dry runs.` : `Costs ${cost} coins. Balance ${me?.coins ?? '…'}.`}</span>
            <Button onClick={() => dry.mutate({ attemptId: state?.attemptId, input })} loading={dry.isPending}><Play size={16} aria-hidden="true" /> Run dry run</Button>
          </div>
        </Card>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Tag tone="accent"><Terminal size={13} aria-hidden="true" /> {dry.data.language}</Tag>
            <Tag>Input: {dry.data.input.text}</Tag>
            <Tag tone="ok">Paid with a {dry.data.paidWith}</Tag>
            <Button size="sm" variant="link" className="ml-auto" onClick={() => dry.reset()}>New dry run</Button>
          </div>
          <Viewer trace={dry.data} code={p?.starterCode?.Python3 ?? ''} />
        </>
      )}
    </>
  );
}
