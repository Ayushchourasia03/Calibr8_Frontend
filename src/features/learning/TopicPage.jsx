import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, ChevronRight, Puzzle } from 'lucide-react';
import { useAllProblems, useCategories } from '@/api/hooks';
import { CODING_TOPICS, TOPIC_STAGES } from '@/config';
import { problemsInTopic } from '@/lib/topics';
import { cn } from '@/lib/utils';
import { NotFoundPage } from '@/features/legal';
import { DIFFS, DailyCard, ProblemRow, Ring, TableHead, hasAcceptance, problemHref } from '@/features/problems';
import { Button, ErrorState, Icon, PageSkeleton } from '@/components/ui';
import { usePageTitle } from '@/hooks';

/** One coding topic from the Library roadmap: where it sits, your progress, and its problems. */
export function TopicPage() {
  const { topic: slug } = useParams();
  const categories = useCategories();
  const known = CODING_TOPICS.find((t) => t.slug === slug);
  const cat = categories.data?.find((c) => c.slug === slug);
  const problems = useAllProblems();
  const all = useMemo(() => problems.data?.items ?? [], [problems.data]);
  const list = useMemo(() => problemsInTopic(slug, all), [slug, all]);
  const name = known?.name ?? cat?.name ?? list[0]?.topic ?? slug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  const [diff, setDiff] = useState('');
  usePageTitle(name);
  if (problems.isError) return <ErrorState error={problems.error} onRetry={problems.refetch} />;
  if (categories.isPending || problems.isPending) return <PageSkeleton />;
  if (!known && !cat && !list.length) return <NotFoundPage />;

  const shown = diff ? list.filter((p) => p.difficulty === diff) : list;
  const solved = list.filter((p) => p.status === 'solved').length;
  const next = list.find((p) => p.status !== 'solved');
  const stage = TOPIC_STAGES.find((s) => s.id === known?.stage);
  const color = stage?.color ?? 'var(--accent)';
  const order = CODING_TOPICS.filter((t) => t.stage === known?.stage);
  const at = order.findIndex((t) => t.slug === slug);
  const flat = TOPIC_STAGES.flatMap((s) => CODING_TOPICS.filter((t) => t.stage === s.id));
  const fi = flat.findIndex((t) => t.slug === slug);
  const [prev, nextTopic] = [flat[fi - 1], flat[fi + 1]];

  return (
    <div style={{ '--stage': color }}>
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-[13px] font-semibold text-muted">
        <Link to="/library" className="text-muted no-underline hover:text-fg">Library</Link>
        <ChevronRight size={14} aria-hidden="true" />
        {stage && <><Link to="/library" className="text-muted no-underline hover:text-fg">{stage.name}</Link><ChevronRight size={14} aria-hidden="true" /></>}
        <span className="text-fg">{name}</span>
      </nav>

      <header className="relative mb-6 overflow-hidden rounded-xl border border-line bg-card shadow-card card-glass">
        <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(600px 220px at 0% 0%, color-mix(in srgb, ${color} 20%, transparent), transparent 70%)` }} />
        <div className="relative flex flex-wrap items-center gap-6 p-6 sm:p-7">
          <span className="grid size-16 shrink-0 place-items-center rounded-[18px] text-[color-mix(in_srgb,var(--stage)_72%,var(--fg))]" style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, boxShadow: `inset 0 0 0 1.5px color-mix(in srgb, ${color} 45%, transparent)` }}>
            <Icon name={known?.icon ?? 'Puzzle'} size={28} />
          </span>
          <div className="min-w-0 grow basis-[320px]">
            {stage && <p className="m-0 text-[12px] font-bold tracking-[0.08em] text-[color-mix(in_srgb,var(--stage)_72%,var(--fg))] uppercase">Stage {TOPIC_STAGES.indexOf(stage) + 1} · {stage.name}{at >= 0 ? ` · topic ${at + 1} of ${order.length}` : ''}</p>}
            <h1 className="m-0 mt-0.5 text-[clamp(28px,3.4vw,40px)] tracking-[-0.035em]">{name}</h1>
            <p className="m-0 mt-1 max-w-[560px] text-[14.5px] text-muted">{known?.blurb ? `${known.blurb}.` : `Practice problems on ${name.toLowerCase()}.`}</p>
          </div>
          {list.length > 0 && (
            <div className="flex items-center gap-5">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Ring value={solved / list.length} size={64} />
                  <span className="absolute inset-0 grid place-items-center text-[13px] font-bold tabular-nums">{Math.round((solved / list.length) * 100)}%</span>
                </div>
                <div>
                  <b className="block font-display text-[22px] leading-none tabular-nums">{solved}<span className="text-[15px] font-semibold text-subtle">/{list.length}</span></b>
                  <span className="text-[12px] text-muted">solved</span>
                </div>
              </div>
              {next && <Button to={problemHref(next)}>{solved ? 'Next unsolved' : 'Start here'} <ArrowRight size={16} aria-hidden="true" /></Button>}
            </div>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {list.length ? (
            <div className="overflow-hidden rounded-xl border border-line bg-card shadow-card card-glass">
              <div className="flex flex-wrap items-center gap-3 border-b border-line p-3 sm:px-4">
                <b className="text-[15px]">Problems</b>
                <div role="group" aria-label="Difficulty" className="ml-auto flex gap-0.5 rounded-pill border border-line bg-fill p-0.5">
                  {[['', 'All'], ...DIFFS].map(([v, l]) => {
                    const n = v ? list.filter((p) => p.difficulty === v).length : list.length;
                    return (
                      <button key={v || 'all'} type="button" aria-pressed={diff === v} disabled={!n} onClick={() => setDiff(v)} className={cn('h-8 cursor-pointer rounded-pill px-3 text-[13px] font-semibold transition-colors disabled:cursor-default disabled:opacity-40', diff === v ? 'bg-card-solid shadow-card' : 'text-muted hover:text-fg')} style={diff === v && v ? { color: `var(--${v})` } : undefined}>
                        {l}<span className="ml-1 opacity-60 tabular-nums">{n}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <TableHead hideTopic hideAcc={!hasAcceptance(shown)} />
              <ol className="m-0 list-none divide-y divide-line p-0" aria-label={`${name} problems`}>
                {shown.map((p, i) => <ProblemRow key={p.id} p={p} i={i} hideTopic hideAcc={!hasAcceptance(shown)} />)}
              </ol>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-line-strong px-6 py-14 text-center">
              <span className="mx-auto mb-3 grid size-12 place-items-center rounded-[14px] bg-fill-2 text-accent-text"><Puzzle size={22} aria-hidden="true" /></span>
              <p className="m-0 font-semibold">No {name.toLowerCase()} problems yet</p>
              <p className="m-0 mx-auto mt-1 max-w-[420px] text-[13.5px] text-muted">Some problems filed under other topics may still use it.</p>
              <Button className="mt-4" size="sm" to={`/problems?q=${encodeURIComponent(name)}`}>Search all problems</Button>
            </div>
          )}

          {(prev || nextTopic) && (
            <nav aria-label="Roadmap" className="mt-5 grid grid-cols-2 gap-3">
              {prev ? (
                <Link to={`/library/${prev.slug}`} className="group flex items-center gap-3 rounded-xl border border-line bg-card px-4 py-3 text-fg no-underline shadow-card transition-colors card-glass hover:border-line-strong">
                  <ArrowLeft size={16} aria-hidden="true" className="shrink-0 text-subtle group-hover:text-accent-text" />
                  <span className="min-w-0"><span className="block text-[11.5px] text-subtle">Previous topic</span><b className="block truncate text-[14px]">{prev.name}</b></span>
                </Link>
              ) : <span />}
              {nextTopic && (
                <Link to={`/library/${nextTopic.slug}`} className="group flex items-center justify-end gap-3 rounded-xl border border-line bg-card px-4 py-3 text-right text-fg no-underline shadow-card transition-colors card-glass hover:border-line-strong">
                  <span className="min-w-0"><span className="block text-[11.5px] text-subtle">Next topic</span><b className="block truncate text-[14px]">{nextTopic.name}</b></span>
                  <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-subtle group-hover:text-accent-text" />
                </Link>
              )}
            </nav>
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
          {stage && (
            <section aria-labelledby="stage-t" className="rounded-xl border border-line bg-card p-4 shadow-card card-glass">
              <h2 id="stage-t" className="m-0 mb-2 text-[15px]">{stage.name}</h2>
              <ol className="m-0 flex list-none flex-col gap-0.5 p-0">
                {order.map((t, i) => {
                  const on = t.slug === slug;
                  return (
                    <li key={t.slug}>
                      <Link to={`/library/${t.slug}`} aria-current={on ? 'page' : undefined} className={cn('-mx-2 flex items-center gap-2.5 rounded-md px-2 py-2 text-[13.5px] no-underline', on ? 'bg-fill-2 font-semibold text-fg' : 'text-muted hover:bg-fill hover:text-fg')}>
                        <span className={cn('grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold', on ? 'text-on-accent' : 'bg-fill-2')} style={on ? { background: color } : undefined}>{i + 1}</span>
                        <span className="truncate">{t.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
          <DailyCard />
        </aside>
      </div>
    </div>
  );
}
