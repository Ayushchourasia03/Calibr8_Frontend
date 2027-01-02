import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, BookOpen, Brain, Calculator, Check, ChevronRight, Puzzle, Search } from 'lucide-react';
import { useAllProblems, useStudySubjects } from '@/api/hooks';
import { CODING_TOPICS, TOPIC_STAGES } from '@/config';
import { DESIGN_ABOUT, DESIGN_LESSONS, DESIGN_PARTS } from '@/content/system-design';
import { designLessons, lastLesson, topicLessons } from '@/lib/localData';
import { problemsInTopic } from '@/lib/topics';
import { cn } from '@/lib/utils';
import { Button, Icon, Skeleton } from '@/components/ui';

/*
 * Library: the map of everything there is to learn.
 * One search filters every shelf. The coding roadmap shows progress per topic from the problem list.
 */

const APTITUDE = [
  [<Calculator key="i" size={19} />, 'Quantitative aptitude', 'Percentages, ratios, time and work, probability and data interpretation.', ['Arithmetic', 'Data interpretation', 'Probability']],
  [<Brain key="i" size={19} />, 'Logical reasoning', 'Series, puzzles, seating, blood relations and syllogisms.', ['Puzzles', 'Series', 'Syllogisms']],
  [<BookOpen key="i" size={19} />, 'Verbal and English', 'Vocabulary, grammar, sentence correction and reading comprehension.', ['Vocabulary', 'Grammar', 'Reading']],
];

const PATTERNS = [
  ['sliding-window', 'Sliding window', 'Contiguous ranges that move'],
  ['two-pointers', 'Two pointers', 'Sorted arrays, pairs'],
  ['prefix-sums', 'Prefix sums', 'Fast range totals'],
  ['monotonic-stack', 'Monotonic stack', 'Next greater element'],
];

const SECTIONS = [['roadmap', 'Coding roadmap'], ['system-design', 'System design'], ['fundamentals', 'CS fundamentals'], ['aptitude', 'Aptitude and verbal'], ['algorithms', 'Algorithms']];

const has = (q, ...fields) => !q || fields.some((f) => f?.toLowerCase().includes(q));

function SectionTitle({ id, title, note, children }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 id={id} className="m-0 text-[21px] tracking-[-0.02em]">{title}</h2>
        {note && <p className="m-0 mt-0.5 text-[13.5px] text-muted">{note}</p>}
      </div>
      {children}
    </div>
  );
}

/* ---------------- coding roadmap ---------------- */

function TopicRow({ t, stats, loaded }) {
  const total = stats?.total ?? 0;
  const solved = stats?.solved ?? 0;
  return (
    <li>
      <Link to={`/library/${t.slug}`} className="group flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-fg no-underline transition-colors hover:bg-fill">
        <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[color-mix(in_srgb,var(--stage)_16%,transparent)] text-[var(--stage)]"><Icon name={t.icon} size={17} /></span>
        <span className="min-w-0 grow">
          <span className="flex items-baseline justify-between gap-2">
            <b className="min-w-0 text-[14px] leading-tight">{t.name}{topicLessons.done(t.slug) && <Check size={13} strokeWidth={3} role="img" aria-label="Lesson done" className="ml-1 inline text-success" />}</b>
            {total > 0 && <span className="shrink-0 text-[11.5px] text-subtle tabular-nums">{solved}/{total}</span>}
          </span>
          {total > 0 ? (
            <span className="mt-1.5 block h-1 overflow-hidden rounded-pill bg-fill-2" aria-label={`${solved} of ${total} solved`}>
              <span className="block h-full rounded-pill bg-[var(--stage)]" style={{ width: `${(solved / total) * 100}%` }} />
            </span>
          ) : (
            <span className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-muted">{loaded ? 'Problems coming soon' : t.blurb}</span>
          )}
        </span>
        <ChevronRight size={15} aria-hidden="true" className="shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-accent-text" />
      </Link>
    </li>
  );
}

function Roadmap({ q, stats }) {
  const stages = TOPIC_STAGES.map((st) => ({ st, topics: CODING_TOPICS.filter((t) => t.stage === st.id && has(q, t.name, t.blurb)) })).filter((s) => !q || s.topics.length);
  if (!stages.length) return null;
  return (
    <section aria-labelledby="roadmap" id="sec-roadmap" className="scroll-mt-[150px]">
      <SectionTitle id="roadmap" title="Coding roadmap" note="Four stages, in the order worth learning. Each topic starts with videos and a full lesson, then judged problems.">
        <Link to="/problems" className="inline-flex items-center gap-1 text-[13px] font-semibold no-underline">All problems <ArrowRight size={14} aria-hidden="true" /></Link>
      </SectionTitle>
      <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-4">
        {stages.map(({ st, topics }) => {
          const si = TOPIC_STAGES.indexOf(st);
          const all = CODING_TOPICS.filter((t) => t.stage === st.id);
          const total = all.reduce((n, t) => n + (stats.get(t.slug)?.total ?? 0), 0);
          const solved = all.reduce((n, t) => n + (stats.get(t.slug)?.solved ?? 0), 0);
          return (
            <li key={st.id} className="relative flex flex-col rounded-xl border border-line bg-card shadow-card card-glass" style={{ '--stage': st.color }}>
              {si < TOPIC_STAGES.length - 1 && !q && <span aria-hidden="true" className="absolute top-[38px] -right-4 hidden h-px w-4 bg-line-strong xl:block" />}
              <div className="flex items-center gap-3 border-b border-line px-4 py-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full font-display text-[15px] font-extrabold text-[color-mix(in_srgb,var(--stage)_45%,var(--fg))]" style={{ background: `color-mix(in srgb, ${st.color} 14%, transparent)`, boxShadow: `inset 0 0 0 2px ${st.color}` }}>{si + 1}</span>
                <div className="min-w-0 grow">
                  <h3 className="m-0 text-[16px] leading-tight">{st.name}</h3>
                  <span className="block text-[12px] text-muted">{st.note}</span>
                </div>
                {total > 0 && <span className="shrink-0 text-[12px] text-muted tabular-nums">{solved}/{total}</span>}
              </div>
              <ul className="m-0 flex list-none flex-col gap-0.5 p-1.5">
                {topics.map((t) => <TopicRow key={t.slug} t={t} stats={stats.get(t.slug)} loaded={stats.size > 0} />)}
              </ul>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ---------------- system design ---------------- */

const design = (slug) => `/study/system-design/${slug}`;
const designMatches = (q) => DESIGN_LESSONS.filter((l) => has(q, l.name, l.blurb, 'system design'));

function SystemDesign({ q }) {
  const found = q ? designMatches(q) : [];
  if (q && !found.length) return null;
  const last = DESIGN_LESSONS.find((l) => l.slug === lastLesson.get('system-design'));
  return (
    <section aria-labelledby="system-design" id="sec-system-design" className="scroll-mt-[150px]">
      <SectionTitle id="system-design" title="System design" note={`${DESIGN_ABOUT} No earlier knowledge needed.`}>
        {!q && <Button to={design((last ?? DESIGN_LESSONS[0]).slug)}>{last ? `Continue: ${last.name}` : 'Start the course'} <ArrowRight size={16} aria-hidden="true" /></Button>}
      </SectionTitle>
      {q ? (
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-4">
          {found.slice(0, 12).map((l) => (
            <li key={l.slug}>
              <Link to={design(l.slug)} className="block h-full rounded-xl border border-line bg-card p-4 text-fg no-underline shadow-card transition-colors card-glass hover:border-line-strong">
                <b className="block text-[15px] leading-snug">{l.name}</b>
                <span className="mt-1 block text-[12.5px] leading-snug text-muted">{l.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
          {DESIGN_PARTS.map((p, i) => {
            const done = p.lessons.filter((l) => designLessons.done(l.slug)).length;
            const next = p.lessons.find((l) => !designLessons.done(l.slug)) ?? p.lessons[0];
            return (
              <li key={p.id} style={{ '--stage': p.color }}>
                <Link to={design(next.slug)} className="group flex h-full items-center gap-4 rounded-xl border border-line bg-card p-4 text-fg no-underline shadow-card transition-colors card-glass hover:border-line-strong">
                  <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-[color-mix(in_srgb,var(--stage)_16%,transparent)] text-[color-mix(in_srgb,var(--stage)_72%,var(--fg))]"><Icon name={p.icon} size={21} /></span>
                  <span className="min-w-0 grow">
                    <b className="block text-[15.5px] leading-snug">{i + 1}. {p.name}</b>
                    <span className="block text-[12.5px] leading-snug text-muted">{p.note}</span>
                    <span className="mt-2 flex items-center gap-2.5">
                      <span aria-hidden="true" className="h-1 grow overflow-hidden rounded-pill bg-fill-2"><span className="block h-full rounded-pill bg-[var(--stage)]" style={{ width: `${(done / p.lessons.length) * 100}%` }} /></span>
                      <span className="shrink-0 text-[12px] text-subtle tabular-nums">{done}/{p.lessons.length} lessons</span>
                    </span>
                  </span>
                  <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-subtle group-hover:text-accent-text" />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/* ---------------- shelves ---------------- */

function Fundamentals({ q }) {
  const subjects = useStudySubjects();
  const list = (subjects.data ?? []).filter((s) => s.slug !== 'system-design' && has(q, s.name, s.description)); // that one has its own section
  if (q && !list.length) return null;
  const empty = !subjects.isPending && !list.length;
  return (
    <section aria-labelledby="fundamentals" id="sec-fundamentals" className="scroll-mt-[150px]">
      <SectionTitle id="fundamentals" title="CS fundamentals" note="The theory interviews test: lessons organised into chapters." />
      {empty && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-line-strong px-5 py-6 text-[14px] text-muted">
          <span className="grow">{subjects.isError ? 'We could not load the lessons just now.' : 'Lessons are being written. They will appear here.'}</span>
          {subjects.isError && <Button size="sm" variant="ghost" onClick={() => subjects.refetch()}>Try again</Button>}
        </div>
      )}
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
        {subjects.isPending && Array.from({ length: 4 }, (_, i) => <li key={i}><Skeleton className="h-[148px] rounded-xl" /></li>)}
        {list.map((s) => (
          <li key={s.slug}>
            <Link to={`/study/${s.slug}`} className="group flex h-full flex-col rounded-xl border border-line bg-card p-4 text-fg no-underline shadow-card transition-colors card-glass hover:border-line-strong">
              <span className="grid size-11 place-items-center rounded-[12px] bg-fill-2 text-[22px]" aria-hidden="true">{s.icon || '📘'}</span>
              <b className="mt-3 text-[15px] leading-snug">{s.name}</b>
              <span className="mt-1 line-clamp-2 text-[12.5px] text-muted">{s.description}</span>
              <span className="mt-auto inline-flex items-center gap-1 pt-3 text-[12.5px] font-semibold text-accent-text">Open <ArrowRight size={13} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" /></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Aptitude({ q }) {
  const list = APTITUDE.filter(([, n, d, tags]) => has(q, n, d, ...tags));
  if (!list.length) return null;
  return (
    <section aria-labelledby="aptitude" id="sec-aptitude" className="flex scroll-mt-[150px] flex-col">
      <SectionTitle id="aptitude" title="Aptitude and verbal" note="The non-coding half of most online assessments." />
      <ul className="m-0 flex grow list-none flex-col divide-y divide-line overflow-hidden rounded-xl border border-line bg-card p-0 shadow-card card-glass">
        {list.map(([icon, name, blurb, tags]) => (
          <li key={name}>
            <Link to="/practice" className="group flex items-start gap-3.5 px-4 py-4 text-fg no-underline transition-colors hover:bg-fill">
              <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-fill-2 text-accent-text" aria-hidden="true">{icon}</span>
              <span className="min-w-0 grow">
                <b className="block text-[14.5px]">{name}</b>
                <span className="block text-[12.5px] text-muted">{blurb}</span>
                <span className="mt-2 flex flex-wrap gap-1">{tags.map((t) => <span key={t} className="rounded-pill bg-fill-2 px-2 py-0.5 text-[11.5px] font-medium text-muted">{t}</span>)}</span>
              </span>
              <ChevronRight size={16} aria-hidden="true" className="mt-2.5 shrink-0 text-subtle group-hover:text-accent-text" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Algorithms({ q }) {
  const list = PATTERNS.filter(([, n, d]) => has(q, n, d));
  if (!list.length) return null;
  return (
    <section aria-labelledby="algorithms" id="sec-algorithms" className="flex scroll-mt-[150px] flex-col">
      <SectionTitle id="algorithms" title="Algorithms" note="Patterns explained step by step, with animations.">
        <Link to="/algorithms" className="inline-flex items-center gap-1 text-[13px] font-semibold no-underline">All algorithms <ArrowRight size={14} aria-hidden="true" /></Link>
      </SectionTitle>
      <ul className="m-0 grid grow list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
        {list.map(([s, n, d], i) => (
          <li key={s}>
            <Link to={`/algorithms/${s}`} className="group flex h-full flex-col justify-between gap-4 rounded-xl border border-line bg-card p-4 text-fg no-underline shadow-card transition-colors card-glass hover:border-line-strong">
              <span className="font-mono text-[12px] font-bold text-subtle">{String(i + 1).padStart(2, '0')}</span>
              <span>
                <b className="block text-[15px]">{n}</b>
                <span className="text-[12.5px] text-muted">{d}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- page ---------------- */

export function LibraryPage() {
  const [text, setText] = useState('');
  const q = text.trim().toLowerCase();
  const all = useAllProblems().data?.items;
  const stats = useMemo(() => {
    const m = new Map();
    for (const t of CODING_TOPICS) {
      const rows = problemsInTopic(t.slug, all);
      m.set(t.slug, { total: rows.length, solved: rows.filter((p) => p.status === 'solved').length });
    }
    return m;
  }, [all]);
  const subjects = useStudySubjects().data ?? [];
  const nothing = q
    && !CODING_TOPICS.some((t) => has(q, t.name, t.blurb))
    && !designMatches(q).length
    && !subjects.some((s) => has(q, s.name, s.description))
    && !APTITUDE.some(([, n, d, tags]) => has(q, n, d, ...tags))
    && !PATTERNS.some(([, n, d]) => has(q, n, d));

  return (
    <>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="m-0 text-[clamp(30px,4vw,40px)] tracking-[-0.035em]">Library</h1>
          <p className="m-0 mt-1 max-w-[580px] text-[15px] text-muted">Everything worth learning for placements: coding topics, system design, CS fundamentals, aptitude and algorithms.</p>
        </div>
        <label className="relative w-full sm:w-[320px]">
          <span className="sr-only">Search the library</span>
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search topics, subjects, algorithms" className="h-10 w-full rounded-pill border border-line-strong bg-card pr-4 pl-10 text-[14px] text-fg placeholder:text-subtle focus:border-accent focus:outline-none" />
        </label>
      </header>

      {!q && (
        <nav aria-label="Library sections" className="sticky top-[86px] z-20 -mx-1 mb-6 flex gap-1 overflow-x-auto px-1 py-1 [scrollbar-width:none] max-md:top-[64px]">
          <div className="flex gap-1 rounded-pill border border-line bg-card-solid/90 p-1 shadow-card glass">
            {SECTIONS.map(([id, label]) => (
              <a key={id} href={`#sec-${id}`} className="h-8 shrink-0 rounded-pill px-3.5 text-[13px] leading-8 font-semibold whitespace-nowrap text-muted no-underline transition-colors hover:bg-fill hover:text-fg">{label}</a>
            ))}
          </div>
        </nav>
      )}

      {nothing ? (
        <div className="rounded-xl border border-dashed border-line-strong px-6 py-14 text-center">
          <p className="m-0 font-semibold">Nothing in the library matches “{text}”.</p>
          <p className="m-0 mt-1 text-[13.5px] text-muted">Try a shorter word, or search the problems instead.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => setText('')}>Clear search</Button>
            <Button size="sm" to={`/problems?q=${encodeURIComponent(text.trim())}`}><Puzzle size={14} aria-hidden="true" /> Search problems</Button>
          </div>
        </div>
      ) : (
        <div className={cn('flex flex-col gap-12', q && 'gap-8')}>
          <Roadmap q={q} stats={stats} />
          <SystemDesign q={q} />
          <Fundamentals q={q} />
          <div className="grid items-stretch gap-x-6 gap-y-12 lg:grid-cols-2">
            <Aptitude q={q} />
            <Algorithms q={q} />
          </div>
        </div>
      )}
    </>
  );
}
