import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Brain, Check, Clock, Cpu, MessageSquareText, Sparkles, X } from 'lucide-react';
import { endpoints } from '@/api/endpoints';
import { cn, storage } from '@/lib/utils';
import { useToast } from '@/components/ui';
import { APTITUDE, CS_FALLBACK, VERBAL, istDay, pick } from './dailyBank';

const fromBank = ([question, options, correct, explanation]) => ({ question, options, correct, explanation });

/** Today's CS fundamentals question from the study API, picked by date; built-in fallback offline. */
async function fetchDailyCs(n) {
  try {
    const subjects = await endpoints.studySubjects();
    const subject = subjects[n % subjects.length];
    const { chapters } = await endpoints.studySubject(subject.slug);
    for (let k = 0; k < 3; k++) {
      const chapter = chapters[(n * 7 + k) % chapters.length];
      const topics = await endpoints.studyChapterTopics(chapter.id);
      const list = Array.isArray(topics) ? topics : topics?.topics ?? [];
      if (!list.length) continue;
      const topic = await endpoints.studyTopic(list[(n * 3 + k) % list.length].slug);
      if (!topic?.mcqs?.length) continue;
      const m = topic.mcqs[n % topic.mcqs.length];
      return { source: 'api', topicSlug: topic.slug, id: m.id, question: m.question, options: m.options, label: subject.name };
    }
  } catch {
    /* fall through to the built-in question */
  }
  return { source: 'bank', ...fromBank(pick(CS_FALLBACK, n)), label: 'Fundamentals' };
}

/** Today's CS question, kept for the day so later visits show it at once. */
export function useDailyCs() {
  const { n, date } = istDay();
  const key = `daily.cs-question.${date}`;
  return useQuery({
    queryKey: ['daily-cs', n],
    queryFn: async () => {
      const kept = storage.get(key, null);
      if (kept) return kept;
      const q = await fetchDailyCs(n);
      if (q.source === 'api') storage.set(key, q);
      return q;
    },
    staleTime: Infinity,
  });
}

/** Time left until the next set (midnight, India time). Its own component, so only these digits re-render. */
function Countdown() {
  const left = () => {
    const now = new Date();
    const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const next = new Date(ist);
    next.setHours(24, 0, 0, 0);
    return next - ist;
  };
  const [ms, setMs] = useState(left);
  useEffect(() => {
    const id = setInterval(() => setMs(left()), 1000);
    return () => clearInterval(id);
  }, []);
  const s = Math.max(0, Math.floor(ms / 1000));
  const pad = (v) => String(v).padStart(2, '0');
  return <b className="font-semibold text-fg tabular-nums">{`${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`}</b>;
}

const KINDS = [
  { kind: 'aptitude', title: 'Aptitude', caption: 'Quant & logic', icon: Brain, color: '#f5a524' },
  { kind: 'verbal', title: 'Verbal', caption: 'English', icon: MessageSquareText, color: '#1fbf8f' },
  { kind: 'cs', title: 'CS core', caption: 'Fundamentals', icon: Cpu, color: '#4f8cff' },
];

function McqCard({ meta, q, saved, onAnswer, index }) {
  const { title, icon: I, color } = meta;
  const [busy, setBusy] = useState(false);
  const caption = q?.label ?? meta.caption;
  const correct = saved && saved.choice === saved.correct;

  const answer = async (i) => {
    if (saved || busy) return;
    setBusy(true);
    await onAnswer(i);
    setBusy(false);
  };

  return (
    <article
      className="dp-card group/card relative flex flex-col overflow-hidden rounded-xl border border-line bg-card p-5 shadow-card glass transition-[border-color,box-shadow] duration-300 hover:border-[color-mix(in_srgb,var(--c)_45%,transparent)] hover:shadow-[0_18px_40px_-24px_var(--c)]"
      style={{ '--c': color, '--i': index }}
      aria-label={title}
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px]" style={{ background: `linear-gradient(90deg, ${color}, color-mix(in srgb, ${color} 30%, transparent))` }} />

      <header className="relative flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-[12px] text-white shadow-[0_8px_18px_-8px_var(--c)]" style={{ background: `linear-gradient(140deg, color-mix(in srgb, ${color} 75%, #fff), ${color})` }}>
          <I size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0 grow">
          <h3 className="m-0 text-[15px] leading-tight">{title}</h3>
          <span className="block truncate text-[12px] text-muted">{caption}</span>
        </div>
        {!saved ? (
          <span className="dp-pulse size-2 shrink-0 rounded-full" style={{ background: color, boxShadow: `0 0 0 4px color-mix(in srgb, ${color} 18%, transparent)` }} title="Not answered yet" />
        ) : (
          <span className={cn('inline-flex animate-pop items-center gap-1 rounded-pill px-2.5 py-1 text-[11.5px] font-bold', correct ? 'bg-success-bg text-success' : 'bg-danger-bg text-danger')}>
            {correct ? <Check size={12} strokeWidth={3} aria-hidden="true" /> : <X size={12} strokeWidth={3} aria-hidden="true" />}
            {correct ? 'Correct' : 'Missed'}
          </span>
        )}
      </header>

      {!q ? (
        <div className="relative mt-5 flex flex-col gap-2">
          <span className="h-4 w-11/12 animate-pulse rounded bg-fill" />
          <span className="mb-2 h-4 w-2/3 animate-pulse rounded bg-fill" />
          <div className="grid gap-2 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <span key={i} className="h-10 animate-pulse rounded-[10px] bg-fill" />)}</div>
        </div>
      ) : (
        <>
          <p className="relative mt-4 mb-4 text-[15px] leading-[1.45] font-semibold tracking-[-0.005em] text-fg">{q.question}</p>
          <ul className="relative m-0 grid list-none gap-2 p-0 sm:grid-cols-2" role="list">
            {q.options.map((o, i) => {
              const isRight = saved && i === saved.correct;
              const isWrong = saved && i === saved.choice && i !== saved.correct;
              const dim = saved && !isRight && !isWrong;
              return (
                <li key={`${i}-${o}`}>
                  <button
                    type="button"
                    disabled={!!saved || busy}
                    onClick={() => answer(i)}
                    aria-label={`Option ${'ABCD'[i]}: ${o}`}
                    className={cn(
                      'dp-opt group/opt flex w-full items-center gap-3 rounded-[10px] border px-3 py-2.5 text-left text-[13.5px] transition-[transform,border-color,background-color,opacity] duration-200',
                      !saved && 'border-line bg-card-2 hover:translate-x-0.5 hover:border-[var(--c)] active:scale-[0.99]',
                      !saved && busy && 'opacity-60',
                      isRight && 'is-right border-success/60 text-fg',
                      isWrong && 'is-wrong border-danger/60 bg-danger-bg',
                      dim && 'border-line opacity-45',
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-6 shrink-0 place-items-center rounded-full border text-[11px] font-bold transition-colors duration-200',
                        !saved && 'border-line-strong text-muted group-hover/opt:border-transparent group-hover/opt:bg-[var(--c)] group-hover/opt:text-white',
                        isRight && 'border-transparent bg-success text-white',
                        isWrong && 'border-transparent bg-danger text-white',
                        dim && 'border-line text-subtle',
                      )}
                    >
                      {isRight ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : isWrong ? <X size={13} strokeWidth={3} aria-hidden="true" /> : 'ABCD'[i]}
                    </span>
                    <span className="grow">{o}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className={cn('dp-why', saved?.explanation && 'is-open')} aria-live="polite">
            <div>
              {saved?.explanation && (
                <div className="mt-3 rounded-[10px] border border-line bg-fill px-3 py-2.5">
                  <span className="mb-0.5 block text-[10.5px] font-bold tracking-[0.08em] uppercase" style={{ color }}>Why</span>
                  <p className="m-0 text-[12.5px] leading-relaxed text-muted">{saved.explanation}</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </article>
  );
}

/** Three short daily questions: aptitude, verbal and CS fundamentals. New set at midnight IST. */
export function DailyPractice() {
  const { n, date } = istDay();
  const apt = fromBank(pick(APTITUDE, n));
  const verbal = fromBank(pick(VERBAL, n, 11));
  const cs = useDailyCs();
  const toast = useToast();
  const questions = { aptitude: apt, verbal, cs: cs.data };

  const keyOf = (kind) => `daily.${kind}.${date}`;
  const [saved, setSaved] = useState(() => Object.fromEntries(KINDS.map(({ kind }) => [kind, storage.get(keyOf(kind), null)])));
  const done = KINDS.filter(({ kind }) => saved[kind]).length;
  const right = KINDS.filter(({ kind }) => saved[kind] && saved[kind].choice === saved[kind].correct).length;

  const check = async (kind, i) => {
    const q = questions[kind];
    if (kind === 'cs' && q.source === 'api') {
      const res = await endpoints.studySubmit(q.topicSlug, { [q.id]: i }).catch(() => null);
      const r = (res?.result ?? []).find((x) => x.mcqId === q.id);
      return r ? { correct: r.correctIndex, explanation: r.explanation ?? '' } : null;
    }
    return { correct: q.correct, explanation: q.explanation };
  };
  const onAnswer = (kind) => async (i) => {
    const res = await check(kind, i);
    if (!res) {
      toast('We could not check that answer. Please try again.', { tone: 'danger' });
      return;
    }
    const next = { choice: i, ...res };
    storage.set(keyOf(kind), next);
    setSaved((s) => ({ ...s, [kind]: next }));
  };

  return (
    <section aria-labelledby="dp-t">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="dp-t" className="m-0 text-xl">Daily practice</h2>
          <p className="m-0 mt-0.5 inline-flex items-center gap-1.5 text-[13px] text-muted">
            <Clock size={13} aria-hidden="true" /> New set in <Countdown />
          </p>
        </div>
        <div className="flex items-center gap-3" aria-label={`${done} of 3 answered`}>
          {done === 3 ? (
            <span className="inline-flex animate-pop items-center gap-1.5 text-[13px] font-semibold text-grad"><Sparkles size={14} className="text-accent-text" aria-hidden="true" /> {right}/3 correct today</span>
          ) : (
            <span className="text-[13px] font-semibold text-muted tabular-nums">{done}/3</span>
          )}
          <span className="flex gap-1.5" aria-hidden="true">
            {KINDS.map(({ kind, color }) => (
              <span key={kind} className="h-1.5 w-7 overflow-hidden rounded-full bg-fill-2">
                <span className="block h-full origin-left rounded-full transition-transform duration-500" style={{ background: color, transform: `scaleX(${saved[kind] ? 1 : 0})` }} />
              </span>
            ))}
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        {KINDS.map((meta, i) => (
          <McqCard key={meta.kind} meta={meta} index={i} q={questions[meta.kind]} saved={saved[meta.kind]} onAnswer={onAnswer(meta.kind)} />
        ))}
      </div>
    </section>
  );
}
