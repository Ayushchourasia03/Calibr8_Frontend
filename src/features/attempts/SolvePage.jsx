import { Fragment, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { AlertTriangle, ArrowLeft, BookOpen, Clock, History, Keyboard, Lightbulb, Lock, NotebookPen, Play, RefreshCw, Send, Terminal } from 'lucide-react';
import { useOpenAttempt, useProblem, useRevealHint, useRunSample, useSubmit } from '@/api/hooks';
import { endpoints } from '@/api/endpoints';
import { LANGUAGES, LEVEL_LABEL } from '@/config';
import { hintCost } from '@/lib/scoring';
import { duration } from '@/lib/utils';
import { useElapsed, useHotkey } from '@/hooks';
import { Statement } from '@/features/problems';
import { Banner, Button, Field, IconButton, Kbd, List, Modal, PageSkeleton, Select, Tabs, Tag, TextArea } from '@/components/ui';
import { CodeEditor } from './CodeEditor';

/** Opens (or reuses) the attempt for this problem. Mode is fixed at open. */
export function useAttempt(problemId, mode) {
  const { state } = useLocation();
  const open = useOpenAttempt();
  const [attemptId, setAttemptId] = useState(state?.attemptId ?? null);
  const started = useRef(false);
  useEffect(() => {
    if (attemptId || started.current) return;
    started.current = true;
    open.mutateAsync({ problemId, mode }).then((a) => setAttemptId(a.id));
  }, [attemptId, problemId, mode, open]);
  return attemptId;
}

function Hints({ attemptId, problem }) {
  const reveal = useRevealHint();
  const [shown, setShown] = useState({});
  const [confirm, setConfirm] = useState(null);
  const open = async (h) => {
    const res = await reveal.mutateAsync({ attemptId, level: h.level });
    setShown((s) => ({ ...s, [h.level]: res.text }));
    setConfirm(null);
  };
  return (
    <>
      <p className="text-[13px] text-muted">Each hint shows its cost before you open it. Costs come off this problem's score. Open them in order.</p>
      <div className="grid gap-2">
        {problem.hints.map((h) => {
          const cost = hintCost(problem.basePoints, h.level);
          const canOpen = h.level === 1 || shown[h.level - 1];
          return (
            <div key={h.level} className="rounded-md border border-line bg-card">
              <div className="flex items-center gap-3 px-4 py-3">
                <Tag>{h.level}</Tag><b className="grow">{h.name}</b>
                {shown[h.level] ? <Tag tone="warn">−{cost} pts used</Tag> : (
                  <Button size="sm" variant="soft" disabled={!canOpen} onClick={() => setConfirm(h)}>Reveal · −{cost} pts</Button>
                )}
              </div>
              {shown[h.level] && <p className="m-0 px-4 pb-4 text-muted">{shown[h.level]}</p>}
            </div>
          );
        })}
      </div>
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title={`Open the ${confirm?.name.toLowerCase()} hint?`} size="sm"
        footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button><Button loading={reveal.isPending} onClick={() => open(confirm)}>Reveal for −{confirm && hintCost(problem.basePoints, confirm.level)} pts</Button></>}>
        <p className="text-muted">This lowers the most you can score on this problem. It also reduces the rating gain, never your base rating.</p>
      </Modal>
    </>
  );
}

function Notes({ problemId }) {
  const [text, setText] = useState('Two deques: decreasing for max, increasing for min.');
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    if (saved) return;
    const id = setTimeout(() => endpoints.saveNote(problemId, text).then(() => setSaved(true)), 800);
    return () => clearTimeout(id);
  }, [text, saved, problemId]);
  return (
    <Field label="Your notes (private)" hint={saved ? 'Saved to your revisit list. Hidden in strict mode.' : 'Saving…'}>
      {(a) => <TextArea {...a} rows={8} value={text} onChange={(e) => { setText(e.target.value); setSaved(false); }} />}
    </Field>
  );
}

export function SolvePage() {
  const { problemId } = useParams();
  const navigate = useNavigate();
  const q = useProblem(problemId);
  const attemptId = useAttempt(problemId, 'relaxed');
  const run = useRunSample();
  const submit = useSubmit();
  const elapsed = useElapsed();
  const [lang, setLang] = useState('Python3');
  const [code, setCode] = useState(null);
  const [leftTab, setLeftTab] = useState('statement');
  const [consoleTab, setConsoleTab] = useState('result');
  const [custom, setCustom] = useState('[1, 3, 6, 10]\n2');
  const [lastSubmit, setLastSubmit] = useState(null);
  const [shortcuts, setShortcuts] = useState(false);

  const p = q.data;
  useEffect(() => { if (p && code == null) setCode(p.starterCode?.[lang] ?? ''); }, [p, code, lang]);
  // draft autosave every 10 s
  useEffect(() => {
    if (!attemptId || code == null) return;
    const id = setTimeout(() => endpoints.saveDraft(attemptId, code, lang), 10_000);
    return () => clearTimeout(id);
  }, [attemptId, code, lang]);

  const doRun = () => attemptId && run.mutate({ attemptId, code, language: lang });
  const doSubmit = async () => {
    if (!attemptId) return;
    const res = await submit.mutateAsync({ attemptId, code, language: lang });
    setLastSubmit(res);
    setConsoleTab('result');
    if (res.tier === 3) navigate(`/problems/${problemId}/result`, { state: { submission: res, mode: 'relaxed' } });
  };
  useHotkey("mod+'", doRun, { allowInInputs: true });
  useHotkey('mod+enter', doSubmit, { allowInInputs: true });
  useHotkey('alt+h', () => setLeftTab('hints'), { allowInInputs: true });

  if (q.isPending || !p) return <PageSkeleton />;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <IconButton label="Back to problem" to={`/problems/${problemId}`}><ArrowLeft size={18} aria-hidden="true" /></IconButton>
        <h1 className="m-0 text-2xl">{p.title}</h1>
        <Tag tone={p.difficulty}>{LEVEL_LABEL[p.difficulty]}</Tag>
        <Tag tone="accent" title="Mode is locked for this question"><Lock size={13} aria-hidden="true" /> Relaxed · 1.0×</Tag>
        <span className="grow" />
        <span className="inline-flex items-center gap-1.5 text-[13px] text-muted tabular-nums" aria-label="Time on question"><Clock size={14} aria-hidden="true" />{duration(elapsed)}</span>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(340px,0.9fr)_minmax(0,1.1fr)]">
        <section className="rounded-lg border border-line bg-card p-5 shadow-card" aria-label="Problem">
          <Tabs
            variant="underline"
            label="Problem panels"
            value={leftTab}
            onChange={setLeftTab}
            tabs={[
              { id: 'statement', label: 'Statement', icon: BookOpen, content: <Statement blocks={p.statement} /> },
              { id: 'hints', label: 'Hints', icon: Lightbulb, content: attemptId ? <Hints attemptId={attemptId} problem={p} /> : null },
              { id: 'notes', label: 'Notes', icon: NotebookPen, content: <Notes problemId={problemId} /> },
              {
                id: 'subs', label: 'Submissions', icon: History, content: (
                  <List>
                    {p.attempts.map((a) => (
                      <div key={a.id} className="flex w-full items-center gap-3">
                        <Tag tone={a.tier === 3 ? 'ok' : 'warn'}>Tier {a.tier}</Tag><span className="grow">{a.verdict} · {a.points} pts</span><span className="text-[13px] text-muted">{a.when}</span>
                      </div>
                    ))}
                  </List>
                ),
              },
            ]}
          />
        </section>

        <section className="flex flex-col overflow-hidden rounded-lg border border-line-strong bg-code shadow-glow" aria-label="Editor">
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-fill p-2.5">
            <label htmlFor="lang" className="sr-only">Language</label>
            <Select id="lang" value={lang} onChange={(e) => setLang(e.target.value)} className="h-[34px] min-h-0 w-auto py-0 text-[13px]">
              {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
            </Select>
            <Tag>Draft autosaves</Tag>
            <span className="grow" />
            <IconButton label="Reset code" onClick={() => setCode(p.starterCode?.[lang] ?? '')}><RefreshCw size={16} aria-hidden="true" /></IconButton>
            <IconButton label="Keyboard shortcuts" onClick={() => setShortcuts(true)}><Keyboard size={16} aria-hidden="true" /></IconButton>
          </div>
          <CodeEditor value={code ?? ''} onChange={setCode} language={lang} />
          <div className="border-t border-line">
            <Tabs
              variant="underline"
              label="Console"
              value={consoleTab}
              onChange={setConsoleTab}
              className="px-2.5"
              panelClassName="mt-0 px-1.5 py-3.5 font-mono text-[13px] text-code-fg"
              tabs={[
                {
                  id: 'result', label: 'Result', icon: Terminal, content: (
                    <div aria-live="polite">
                      {submit.isPending && <p className="font-sans text-muted">Judging… tiers run in order.</p>}
                      {lastSubmit && lastSubmit.tier < 3 && (
                        <Banner tone="danger" icon={AlertTriangle} className="mb-3 font-sans">
                          <b>Tier {lastSubmit.failure.tier} failed: {lastSubmit.failure.kind.toLowerCase()}</b> on test {lastSubmit.failure.test} of {lastSubmit.failure.of}. Tier {lastSubmit.tier} passed ({lastSubmit.points} pts).
                        </Banner>
                      )}
                      {lastSubmit?.firstFailingCase && <><Label>First failing case (small tests only)</Label><pre className="mt-1 mb-3 whitespace-pre-wrap">{lastSubmit.firstFailingCase}</pre></>}
                      {run.data && <><Label>Sample</Label><pre className="mt-1 whitespace-pre-wrap">{p.sample.input.replace('\n', ', k = ')} → {run.data.output}   {run.data.passed ? '✓' : '✗'} expected {run.data.expected} · {run.data.timeMs} ms</pre></>}
                      {!run.data && !lastSubmit && !submit.isPending && <p className="font-sans text-muted">Run the sample or submit to see results here.</p>}
                    </div>
                  ),
                },
                { id: 'custom', label: 'Custom input', content: <><label htmlFor="ci" className="sr-only">Custom input</label><TextArea id="ci" rows={3} className="font-mono" value={custom} onChange={(e) => setCustom(e.target.value)} /></> },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line bg-fill p-2.5">
            <Button size="sm" variant="ghost" to={`/solve/${problemId}/dry-run`} state={{ attemptId }}><Play size={14} aria-hidden="true" /> Dry run</Button>
            <span className="grow" />
            <Button variant="ghost" onClick={doRun} loading={run.isPending}><Play size={15} aria-hidden="true" /> Run sample</Button>
            <Button onClick={doSubmit} loading={submit.isPending}><Send size={15} aria-hidden="true" /> Submit</Button>
          </div>
        </section>
      </div>
      <div className="mt-3 flex flex-wrap gap-3.5 text-xs text-muted">
        <span><Kbd>Ctrl</Kbd> + <Kbd>'</Kbd> Run</span><span><Kbd>Ctrl</Kbd> + <Kbd>Enter</Kbd> Submit</span><span><Kbd>Alt</Kbd> + <Kbd>H</Kbd> Hints</span>
      </div>
      <Modal open={shortcuts} onClose={() => setShortcuts(false)} title="Keyboard shortcuts" size="sm">
        <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 text-sm">
          {[["Ctrl '", 'Run sample'], ['Ctrl Enter', 'Submit'], ['Alt H', 'Open hints'], ['/', 'Search'], ['Esc', 'Close dialog']].map(([k, v]) => <Fragment key={k}><dt><Kbd>{k}</Kbd></dt><dd className="m-0 font-semibold">{v}</dd></Fragment>)}
        </dl>
      </Modal>
    </>
  );
}

const Label = ({ children }) => <span className="font-sans text-xs font-semibold tracking-[0.05em] text-muted uppercase">{children}</span>;
