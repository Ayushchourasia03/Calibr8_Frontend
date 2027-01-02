import { useMemo, useReducer, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { ArrowRight, BookOpen, Check, ChevronRight, Code2, Puzzle } from 'lucide-react';
import { useAllProblems, useCategories } from '@/api/hooks';
import { CODING_TOPICS, TOPIC_STAGES } from '@/config';
import { TOPIC_VIDEOS, hasTopicLesson, loadTopicLesson } from '@/content/topics';
import { Reader } from '@/components/layout/Reader';
import { topicLessons } from '@/lib/localData';
import { problemsInTopic, roadmapTopicFor } from '@/lib/topics';
import { cn } from '@/lib/utils';
import { NotFoundPage } from '@/features/legal';
import { DIFFS, DailyCard, ProblemRow, Ring, hasAcceptance, problemHref } from '@/features/problems';
import { Button, ErrorState, Icon, PageSkeleton, Query } from '@/components/ui';
import { usePageTitle } from '@/hooks';
import { TopicLesson } from './lesson/TopicLesson';

const ROADMAP = TOPIC_STAGES.flatMap((s) => CODING_TOPICS.filter((t) => t.stage === s.id));

/** Every problem of the topic, by difficulty. */
function Practice({ list, name }) {
  const [diff, setDiff] = useState('');
  const shown = diff ? list.filter((p) => p.difficulty === diff) : list;
  const acceptance = hasAcceptance(list);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 @min-[1120px]:grid-cols-[minmax(0,1fr)_300px]">
      {list.length ? (
        <div className="@container overflow-hidden rounded-xl border border-line bg-card shadow-card card-glass">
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
          <ol className="m-0 list-none p-1.5" aria-label={`${name} problems`}>
            {shown.map((p, i) => <ProblemRow key={p.id} p={p} i={i} acceptance={acceptance} />)}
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
      <aside className="@min-[1120px]:sticky @min-[1120px]:top-[94px]"><DailyCard /></aside>
    </div>
  );
}

function View({ to, on, icon: I, children, note }) {
  return (
    <Link to={to} replace preventScrollReset aria-current={on ? 'page' : undefined} className={cn('-mb-px inline-flex h-12 items-center gap-2 border-b-2 px-1 text-[14.5px] font-semibold no-underline transition-colors', on ? 'border-fg text-fg' : 'border-transparent text-muted hover:text-fg')}>
      <I size={16} aria-hidden="true" />{children}{note != null && <span className="text-[12.5px] font-medium text-subtle tabular-nums">{note}</span>}
    </Link>
  );
}

/** One coding topic of the roadmap: learn it (videos, theory, a quick check), then practise it. */
export function TopicPage() {
  const { topic: slug } = useParams();
  const [params] = useSearchParams();
  const categories = useCategories();
  const known = CODING_TOPICS.find((t) => t.slug === slug);
  const cat = categories.data?.find((c) => c.slug === slug);
  const problems = useAllProblems();
  const all = useMemo(() => problems.data?.items ?? [], [problems.data]);
  const list = useMemo(() => problemsInTopic(slug, all), [slug, all]);
  const name = known?.name ?? cat?.name ?? list[0]?.topic ?? slug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  const taught = hasTopicLesson(slug);
  const lesson = useQuery({ queryKey: ['topic-lesson', slug], queryFn: () => loadTopicLesson(slug), enabled: taught, staleTime: Infinity });
  const [, tick] = useReducer((n) => n + 1, 0); // a finished lesson is stored outside React
  usePageTitle(name);
  const learn = taught && params.get('view') !== 'practice';

  const groups = TOPIC_STAGES.map((s, i) => ({
    id: s.id, number: i + 1, title: s.name,
    items: ROADMAP.filter((t) => t.stage === s.id).map((t) => ({ slug: t.slug, to: `/library/${t.slug}`, label: t.name, done: topicLessons.done(t.slug) })),
  }));
  const done = ROADMAP.filter((t) => topicLessons.done(t.slug)).length;
  const status = (
    <div>
      <p className="m-0 flex justify-between text-[12.5px] text-muted"><span>{ROADMAP.length} topics</span><span className="tabular-nums">{done} done</span></p>
      <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-pill bg-fill-2"><span className="block h-full rounded-pill bg-success" style={{ width: `${(done / ROADMAP.length) * 100}%` }} /></div>
    </div>
  );

  // the problem set calls some topics by another name: "Stack" is taught in Stacks and queues
  const home = !known && !categories.isPending && roadmapTopicFor(cat?.name ?? name);
  if (home) return <Navigate to={`/library/${home}${learn || !params.get('view') ? '' : '?view=practice'}`} replace />;
  if (!learn && problems.isError) return <ErrorState error={problems.error} onRetry={problems.refetch} />;
  if (!known && (categories.isPending || problems.isPending)) return <PageSkeleton />;
  if (!known && !cat && !list.length) return <NotFoundPage />;

  const solved = list.filter((p) => p.status === 'solved').length;
  const next = list.find((p) => p.status !== 'solved');
  const stage = TOPIC_STAGES.find((s) => s.id === known?.stage);
  const color = stage?.color ?? 'var(--accent)';

  return (
    <Reader title="Coding roadmap" groups={groups} current={slug} status={status} end={{ to: '/problems', label: 'All problems' }}>
      <div style={{ '--stage': color }}>
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-[13px] font-semibold text-muted">
          <Link to="/library" className="text-muted no-underline hover:text-fg">Library</Link>
          <ChevronRight size={14} aria-hidden="true" />
          {stage && <><Link to="/library" className="text-muted no-underline hover:text-fg">{stage.name}</Link><ChevronRight size={14} aria-hidden="true" /></>}
          <span className="text-fg">{name}</span>
        </nav>

        <header className="relative mb-5 overflow-hidden rounded-xl border border-line bg-card shadow-card card-glass">
          <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(600px 220px at 0% 0%, color-mix(in srgb, ${color} 20%, transparent), transparent 70%)` }} />
          <div className="relative flex flex-wrap items-center gap-x-5 gap-y-4 px-5 pt-5 pb-4 sm:px-6">
            <span className="grid size-14 shrink-0 place-items-center rounded-[16px] text-[color-mix(in_srgb,var(--stage)_72%,var(--fg))]" style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, boxShadow: `inset 0 0 0 1.5px color-mix(in srgb, ${color} 45%, transparent)` }}>
              <Icon name={known?.icon ?? 'Puzzle'} size={25} />
            </span>
            <div className="min-w-0 grow basis-[240px]">
              <h1 className="m-0 text-[clamp(25px,3vw,34px)] leading-tight tracking-[-0.035em]">{name}</h1>
              <p className="m-0 mt-0.5 max-w-[560px] text-[14.5px] text-muted">{known?.blurb ? `${known.blurb}.` : `Practice problems on ${name.toLowerCase()}.`}</p>
            </div>
            {list.length > 0 && (
              <div className="flex items-center gap-5">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Ring value={solved / list.length} size={56} />
                    <span className="absolute inset-0 grid place-items-center text-[12px] font-bold tabular-nums">{Math.round((solved / list.length) * 100)}%</span>
                  </div>
                  <div>
                    <b className="block font-display text-[20px] leading-none tabular-nums">{solved}<span className="text-[14px] font-semibold text-subtle">/{list.length}</span></b>
                    <span className="text-[12px] text-muted">solved</span>
                  </div>
                </div>
                {next && !learn && <Button to={problemHref(next)}>{solved ? 'Next unsolved' : 'Start here'} <ArrowRight size={16} aria-hidden="true" /></Button>}
              </div>
            )}
          </div>
          {taught && (
            <nav aria-label="Ways to study" className="relative flex gap-6 border-t border-line px-5 sm:px-6">
              <View to="?" on={learn} icon={BookOpen}>Learn{topicLessons.done(slug) && <Check size={14} strokeWidth={3} role="img" aria-label="Done" className="text-success" />}</View>
              <View to="?view=practice" on={!learn} icon={Code2} note={list.length || undefined}>Practise</View>
            </nav>
          )}
        </header>

        {learn
          ? <Query q={lesson}>{(source) => <TopicLesson key={slug} source={source} videos={TOPIC_VIDEOS[slug] ?? []} topic={name} problems={list} bank={all} passed={topicLessons.done(slug)} onPass={() => { topicLessons.finish(slug); tick(); }} practiceTo="?view=practice" />}</Query>
          : problems.isPending ? <PageSkeleton /> : <Practice key={slug} list={list} name={name} />}
      </div>
    </Reader>
  );
}
