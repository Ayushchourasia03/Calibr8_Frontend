import { Link } from 'react-router';
import { BookOpen, Brain, Calculator, ChevronRight, GitBranch, Puzzle } from 'lucide-react';
import { useStudySubjects } from '@/api/hooks';
import { CODING_TOPICS, TOPIC_STAGES } from '@/config';
import { Button, Card, Icon, PageHeader, SectionHead, Skeleton, Tag } from '@/components/ui';
import { SubjectCard } from '@/features/study';

const APTITUDE = [
  [Calculator, 'Quantitative aptitude', 'Percentages, ratios, time and work, probability and data interpretation.', ['Arithmetic', 'Data interpretation', 'Probability']],
  [Brain, 'Logical reasoning', 'Series, puzzles, seating, blood relations and syllogisms.', ['Puzzles', 'Series', 'Syllogisms']],
  [BookOpen, 'Verbal and English', 'Vocabulary, grammar, sentence correction and reading comprehension.', ['Vocabulary', 'Grammar', 'Reading']],
];

const PATTERNS = [
  ['sliding-window', 'Sliding window', 'Contiguous ranges that move'],
  ['two-pointers', 'Two pointers', 'Sorted arrays, pairs'],
  ['prefix-sums', 'Prefix sums', 'Fast range totals'],
  ['monotonic-stack', 'Monotonic stack', 'Next greater element'],
];

export function LibraryPage() {
  const subjects = useStudySubjects();
  return (
    <>
      <PageHeader
        title="Library"
        lead="Everything in one place: coding topics, CS fundamentals, aptitude and verbal, and every algorithm explained."
        actions={<><Button variant="ghost" to="/algorithms"><GitBranch size={16} aria-hidden="true" /> Algorithms</Button><Button to="/problems"><Puzzle size={16} aria-hidden="true" /> All problems</Button></>}
      />

      <section aria-labelledby="tp-t">
        <SectionHead id="tp-t" title="Coding topics"><span>A path in four stages, in the order worth learning</span></SectionHead>
        <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-4">
          {TOPIC_STAGES.map((st, si) => (
            <li key={st.id} className="relative flex flex-col overflow-hidden rounded-lg border border-line bg-card shadow-card glass" style={{ '--stage': st.color }}>
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[var(--stage)]" />
              <div className="flex items-center gap-3 px-4 pt-5 pb-3">
                <span className="grid size-9 place-items-center rounded-full border-2 border-[var(--stage)] font-display text-[15px] font-extrabold text-[var(--stage)]">{si + 1}</span>
                <div>
                  <h3 className="m-0 text-[16px]">{st.name}</h3>
                  <span className="text-[12px] text-muted">{st.note}</span>
                </div>
              </div>
              <ul className="m-0 flex list-none flex-col gap-1 p-2 pt-0">
                {CODING_TOPICS.filter((t) => t.stage === st.id).map((t) => (
                  <li key={t.slug}>
                    <Link to={`/library/${t.slug}`} className="group flex items-center gap-3 rounded-md px-2.5 py-2.5 text-fg no-underline transition-colors hover:bg-fill">
                      <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[color-mix(in_srgb,var(--stage)_16%,transparent)] text-[var(--stage)]"><Icon name={t.icon} size={17} /></span>
                      <span className="min-w-0 grow">
                        <b className="block text-[14.5px] leading-tight">{t.name}</b>
                        <span className="block truncate text-[12px] text-muted">{t.blurb}</span>
                      </span>
                      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-accent-text" />
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="st-t" className="mt-10">
        <SectionHead id="st-t" title="CS fundamentals" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.isPending && Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-36 rounded-lg" />)}
          {subjects.data?.map((s) => <SubjectCard key={s.slug} s={s} />)}
        </div>
      </section>

      <section aria-labelledby="ap-t" className="mt-10">
        <SectionHead id="ap-t" title="Aptitude and verbal" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {APTITUDE.map(([I, name, blurb, tags]) => (
            <Card key={name} to="/practice" className="flex flex-col gap-2.5">
              <span className="grid size-12 place-items-center rounded-[14px] bg-fill-2 text-accent-text" aria-hidden="true"><I size={22} /></span>
              <h3 className="mt-1 mb-0 text-[17px]">{name}</h3>
              <p className="m-0 text-[13px] text-muted">{blurb}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">{tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="pl-t" className="mt-10">
        <SectionHead id="pl-t" title="Algorithms"><Link to="/algorithms" className="inline-flex items-center gap-1">Open the algorithms library <ChevronRight size={14} aria-hidden="true" /></Link></SectionHead>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {PATTERNS.map(([s, n, d]) => (
            <Card key={s} pad="sm" to={`/algorithms/${s}`}><b>{n}</b><p className="mt-1 mb-0 text-[13px] text-muted">{d}</p></Card>
          ))}
        </div>
      </section>
    </>
  );
}
