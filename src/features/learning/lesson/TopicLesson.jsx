import { useMemo } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Check } from 'lucide-react';
import { Outline } from '@/components/layout/Reader';
import { Button, Card, CardHead } from '@/components/ui';
import { CompanyMarks, DiffPill, problemHref } from '@/features/problems';
import { parseLesson, readingMinutes } from '@/lib/lesson';
import { outline } from '@/lib/outline';
import { LessonBlocks } from './LessonBlocks';
import { LessonCheck } from './QuickCheck';
import { useOpenAtHash } from './useLesson';
import { VideoSpace } from './VideoSpace';

function PracticeRows({ rows }) {
  return (
    <ul className="m-0 list-none divide-y divide-line overflow-hidden rounded-lg border border-line p-0">
      {rows.map((p) => (
        <li key={p.id} className="relative m-0 flex items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-fill">
          <span className="min-w-0 grow">
            <Link to={problemHref(p)} className="text-[14px] font-semibold text-fg no-underline after:absolute after:inset-0 hover:underline">{p.title}</Link>
            {p.status === 'solved' && <Check size={14} strokeWidth={3} role="img" aria-label="Solved" className="ml-1.5 inline text-success" />}
          </span>
          {p.companyCount > 0 && <CompanyMarks p={p} size={22} className="shrink-0 max-sm:hidden" />}
          <DiffPill d={p.difficulty} />
        </li>
      ))}
    </ul>
  );
}

/** Videos, theory, a quick check and the first questions of one roadmap topic, in that order. */
export function TopicLesson({ source, videos, topic, problems, bank, passed, onPass, practiceTo }) {
  useOpenAtHash();
  const blocks = useMemo(() => parseLesson(source), [source]);
  const quiz = blocks.find((b) => b.type === 'quiz');
  const byId = useMemo(() => new Map(bank.map((p) => [p.id, p])), [bank]);
  const next = useMemo(() => {
    const order = { easy: 0, medium: 1, hard: 2 };
    return [...problems].filter((p) => p.status !== 'solved').sort((a, b) => order[a.difficulty] - order[b.difficulty] || b.companyCount - a.companyCount).slice(0, 6);
  }, [problems]);
  const parts = useMemo(() => [
    { id: 'videos', label: 'Videos' },
    ...outline(source),
    ...(quiz ? [{ id: 'check', label: 'Check yourself' }] : []),
    ...(next.length ? [{ id: 'practise', label: 'Practise' }] : []),
  ], [source, quiz, next.length]);
  const tryNow = (slugs) => {
    const rows = slugs.map((s) => byId.get(s)).filter(Boolean);
    return rows.length > 0 && <div className="my-5"><p className="m-0 mb-2 text-[13.5px] font-semibold">Try it now</p><PracticeRows rows={rows} /></div>;
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 @min-[900px]:grid-cols-[minmax(0,1fr)_212px]">
      <div className="@container flex min-w-0 flex-col gap-4">
        <VideoSpace videos={videos} />
        <Card className="lesson-text">
          <div className="mx-auto max-w-[780px]">
            <p className="m-0 text-[13px] text-muted">About {readingMinutes(blocks)} minutes to read. Every program is complete: copy it, run it, change it.</p>
            <LessonBlocks blocks={blocks} practice={tryNow} />
          </div>
        </Card>
        {quiz && <LessonCheck questions={quiz.questions} passed={passed} onPass={onPass} />}
        {next.length > 0 && (
          <Card id="practise" className="scroll-mt-24">
            <CardHead title={`Practise ${topic.toLowerCase()}`} sub="Easiest first, and the ones companies ask most.">
              <Button size="sm" variant="ghost" to={practiceTo} className="shrink-0">All {problems.length}<ArrowRight size={14} aria-hidden="true" /></Button>
            </CardHead>
            <PracticeRows rows={next} />
          </Card>
        )}
      </div>
      <aside className="sticky top-[94px] hidden @min-[900px]:block"><Outline items={parts} /></aside>
    </div>
  );
}
