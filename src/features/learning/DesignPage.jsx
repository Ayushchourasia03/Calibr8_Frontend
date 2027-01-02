import { useEffect, useMemo, useReducer } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Navigate, useParams } from 'react-router';
import { Check, ChevronRight, Clock } from 'lucide-react';
import { Outline, Reader } from '@/components/layout/Reader';
import { Card, Icon, Query, Tag } from '@/components/ui';
import { DESIGN_LESSONS, DESIGN_MOVED, DESIGN_PARTS, loadDesignLesson } from '@/content/system-design';
import { NotFoundPage } from '@/features/legal';
import { SubjectPicker } from '@/features/study';
import { usePageTitle } from '@/hooks';
import { parseLesson, readingMinutes } from '@/lib/lesson';
import { designLessons, lastLesson } from '@/lib/localData';
import { outline } from '@/lib/outline';
import { LessonBlocks } from './lesson/LessonBlocks';
import { LessonCheck } from './lesson/QuickCheck';
import { ReadingScale } from './lesson/ReadingScale';
import { useOpenAtHash } from './lesson/useLesson';
import { VideoSpace } from './lesson/VideoSpace';

const SUBJECT = 'system-design';
const at = (slug) => `/study/${SUBJECT}/${slug}`;
const one = (slug) => ({ queryKey: ['design-lesson', slug], queryFn: () => loadDesignLesson(slug), staleTime: Infinity });

/** The course opens where this person stopped reading, or at its first lesson. */
export function DesignStartPage() {
  const last = lastLesson.get(SUBJECT);
  return <Navigate replace to={at(DESIGN_LESSONS.some((l) => l.slug === last) ? last : DESIGN_LESSONS[0].slug)} />;
}

function Lesson({ lesson, source, onPass }) {
  useOpenAtHash();
  const blocks = useMemo(() => parseLesson(source), [source]);
  const quiz = blocks.find((b) => b.type === 'quiz');
  const { part, partNumber } = lesson;
  const done = designLessons.done(lesson.slug);
  const parts = useMemo(() => [...outline(source), { id: 'check', label: 'Check yourself', done }], [source, done]);
  return (
    <div className={`lesson-ink ink-${part.id}`}>
      <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-muted">
        <Link to="/library" className="text-muted no-underline hover:text-fg">Library</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <Link to="/library#sec-system-design" className="text-muted no-underline hover:text-fg">System design</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span className="text-fg">{partNumber}. {part.name}</span>
      </nav>
      <header className="mb-5 rounded-xl border border-line bg-card shadow-card card-glass">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4 px-5 py-5 sm:px-6">
          <span className="grid size-14 shrink-0 place-items-center rounded-[16px] bg-fill-2"><Icon name={part.icon} size={25} /></span>
          <div className="min-w-0 grow basis-[240px]">
            <h1 className="m-0 text-[clamp(24px,3vw,33px)] leading-tight tracking-[-0.035em]">{lesson.name}</h1>
            <p className="m-0 mt-1 max-w-[600px] text-[14.5px] text-muted">{lesson.blurb}.</p>
          </div>
          {done ? <Tag tone="ok"><Check size={13} aria-hidden="true" /> Done</Tag> : <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted"><Clock size={15} aria-hidden="true" />{readingMinutes(blocks)} minutes</span>}
        </div>
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 @min-[860px]:grid-cols-[minmax(0,1fr)_212px]">
        <div className="@container flex min-w-0 flex-col gap-4">
          <VideoSpace videos={[lesson.video]} />
          <Card className="lesson-text"><div className="@container mx-auto max-w-[780px] [&>:first-child]:mt-0"><LessonBlocks blocks={blocks} /></div></Card>
          <LessonCheck questions={quiz.questions} passed={done} onPass={onPass} answered={done ? [] : designLessons.answers(lesson.slug)} onRight={(i) => designLessons.answer(lesson.slug, i)} />
        </div>
        <aside className="sticky top-[94px] hidden @min-[860px]:block"><Outline items={parts} scale={<ReadingScale end="check" title="Reading progress" />} /></aside>
      </div>
    </div>
  );
}

/** One lesson of the system design course, with the whole course beside it. */
export function DesignLessonPage() {
  const { lesson: slug } = useParams();
  const qc = useQueryClient();
  const lesson = DESIGN_LESSONS.find((l) => l.slug === slug);
  const q = useQuery({ ...one(slug), enabled: !!lesson });
  const [, tick] = useReducer((n) => n + 1, 0); // a finished lesson is stored outside React
  usePageTitle(lesson ? `${lesson.name}, system design` : 'System design');
  const ready = q.isSuccess;
  useEffect(() => { if (ready) lastLesson.set(SUBJECT, slug); }, [ready, slug]);

  if (DESIGN_MOVED[slug]) return <Navigate replace to={at(DESIGN_MOVED[slug])} />;
  if (!lesson) return <NotFoundPage />;
  const groups = DESIGN_PARTS.map((p, i) => ({
    id: p.id, number: i + 1, title: p.name,
    items: p.lessons.map((l) => ({ slug: l.slug, to: at(l.slug), label: l.name, done: designLessons.done(l.slug) })),
  }));
  const done = DESIGN_LESSONS.filter((l) => designLessons.done(l.slug)).length;
  const status = (
    <div>
      <p className="m-0 flex justify-between text-[12.5px] text-muted"><span>{DESIGN_LESSONS.length} lessons</span><span className="tabular-nums">{done} done</span></p>
      <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-pill bg-fill-2"><span className="block h-full rounded-pill bg-fg" style={{ width: `${(done / DESIGN_LESSONS.length) * 100}%` }} /></div>
    </div>
  );
  return (
    <Reader title="System design" groups={groups} current={slug} top={<SubjectPicker subject={SUBJECT} name="System design" />} status={status} scale={ready && <div key={slug} className={`ink-${lesson.part.id}`}><ReadingScale end="check" /></div>} onAim={(l) => void qc.prefetchQuery(one(l.slug))} end={{ to: '/library', label: 'Back to the library' }}>
      <Query q={q}>{(source) => <Lesson key={slug} lesson={lesson} source={source} onPass={() => { designLessons.finish(slug); tick(); }} />}</Query>
    </Reader>
  );
}
