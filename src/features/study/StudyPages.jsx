import { useEffect, useMemo, useReducer, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { BookOpen, Check, ChevronsUpDown, X } from 'lucide-react';
import { useStudyContents, useStudySubjects, useStudySubmit, useStudyTopic, useWarmStudyTopic } from '@/api/hooks';
import { useSignInGate } from '@/hooks';
import { DESIGN_ABOUT } from '@/content/system-design';
import { lastLesson, lessons } from '@/lib/localData';
import { outline, withoutTitle } from '@/lib/outline';
import { cn } from '@/lib/utils';
import { Outline, Reader } from '@/components/layout/Reader';
import { Banner, Button, Card, CardHead, EmptyState, Markdown, Modal, PageHeader, Query, Skeleton, Tag } from '@/components/ui';

const ACRONYMS = { er: 'ER', dbms: 'DBMS', oop: 'OOP', oops: 'OOPs', sql: 'SQL', acid: 'ACID', nosql: 'NoSQL', postgresql: 'PostgreSQL', os: 'OS', cpu: 'CPU', io: 'I/O', tcp: 'TCP', udp: 'UDP', ip: 'IP', http: 'HTTP', https: 'HTTPS', dns: 'DNS', osi: 'OSI', lan: 'LAN', wan: 'WAN', api: 'API', apis: 'APIs', cap: 'CAP', uml: 'UML', solid: 'SOLID', cn: 'CN' };
/** The API title-cases slugs ("Er Model", "Transactions And Acid"); restore acronyms and small words. */
const tidy = (name = '') => name.replace(/[A-Za-z]+/g, (w, at) => ACRONYMS[w.toLowerCase()] ?? (at > 0 && /^(And|At|By|For|From|In|Of|On|The|To|Vs|With)$/.test(w) ? w.toLowerCase() : w));

/** CS fundamentals study material (backend /api/study). */
export function StudyHomePage() {
  const q = useStudySubjects();
  return (
    <>
      <PageHeader crumbs={[['Library', '/library'], ['CS fundamentals']]} title="CS fundamentals" lead="Short lessons on the subjects interviews ask about, each with a few questions to check yourself." />
      <Query q={q}>
        {(subjects) => (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((s) => <SubjectCard key={s.slug} s={s} />)}
          </div>
        )}
      </Query>
    </>
  );
}

export function SubjectCard({ s }) {
  return (
    <Card to={`/study/${s.slug}`} className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <span className="grid size-12 place-items-center rounded-[14px] bg-fill-2 text-2xl" aria-hidden="true">{s.icon || '📘'}</span>
      </div>
      <h3 className="mt-1 mb-0 text-[17px]">{s.name}</h3>
      <p className="m-0 text-[13px] text-muted">{s.slug === 'system-design' ? DESIGN_ABOUT : s.description}</p>
    </Card>
  );
}

/** A subject opens as its lessons: where this person stopped reading, or the first one. */
export function StudySubjectPage() {
  const { subject } = useParams();
  const q = useStudyContents(subject);
  return (
    <Query q={q}>
      {(s) => {
        const all = s.chapters.flatMap((c) => c.topics);
        const last = lastLesson.get(subject);
        const open = all.find((t) => t.slug === last) ?? all[0];
        return open ? <Navigate replace to={`/study/${subject}/${open.slug}`} /> : (
          <>
            <PageHeader crumbs={[['Library', '/library'], ['CS fundamentals', '/study'], [s.name]]} title={s.name} lead={s.description} />
            <EmptyState icon={BookOpen} title="No lessons published yet">They will appear here as they are written.</EmptyState>
          </>
        );
      }}
    </Query>
  );
}

function Quiz({ topic, onPass }) {
  const submit = useStudySubmit();
  const gate = useSignInGate();
  const [answers, setAnswers] = useState({});
  const graded = Object.fromEntries((submit.data?.result ?? []).map((r) => [r.mcqId, r]));
  const answered = Object.keys(answers).length;
  const missing = topic.mcqs.length - answered;
  const [asking, setAsking] = useState(false);
  const check = gate(() => {
    setAsking(false);
    submit.mutate({ slug: topic.slug, answers }, { onSuccess: (r) => { if (r.score === topic.mcqs.length) { lessons.pass(topic.slug); onPass(); } } });
  });
  return (
    <Card id="check" className="scroll-mt-10">
      <CardHead title="Check yourself" sub={`${topic.mcqs.length} ${topic.mcqs.length === 1 ? 'question' : 'questions'} on this lesson.`}>
        {submit.data && <Tag tone={submit.data.score === submit.data.answered ? 'ok' : 'warn'}>{submit.data.score} / {submit.data.answered} correct</Tag>}
      </CardHead>
      {topic.mcqs.map((m, qi) => {
        const g = graded[m.id];
        return (
          <fieldset key={m.id} className="mb-5">
            <legend className="mb-3 font-semibold">{qi + 1}. {m.question}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {m.options.map((o, oi) => {
                const picked = answers[m.id] === oi;
                const state = g ? (oi === g.correctIndex ? 'right' : picked ? 'wrong' : null) : null;
                return (
                  <label key={oi} className={cn('flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 transition', state === 'right' ? 'border-success bg-success-bg' : state === 'wrong' ? 'border-danger bg-danger-bg' : picked ? 'border-accent bg-fill-2' : 'border-line-strong bg-card-2 hover:border-accent')}>
                    <input type="radio" name={m.id} className="sr-only" checked={picked} disabled={!!submit.data} onChange={() => setAnswers((a) => ({ ...a, [m.id]: oi }))} />
                    <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-fill-2 font-mono text-xs font-bold text-accent-text">{String.fromCharCode(65 + oi)}</span>
                    {o}
                    {state === 'right' && <Check size={16} className="ml-auto text-success" aria-label="Correct answer" />}
                    {state === 'wrong' && <X size={16} className="ml-auto text-danger" aria-label="Your answer, incorrect" />}
                  </label>
                );
              })}
            </div>
            {g?.explanation && <p className="mt-2 mb-0 text-[13px] text-muted">{g.explanation}</p>}
          </fieldset>
        );
      })}
      {submit.isError && <Banner tone="danger" className="mb-3">{submit.error.message}</Banner>}
      {submit.data ? (
        <Button variant="ghost" onClick={() => { submit.reset(); setAnswers({}); }}>Try again</Button>
      ) : (
        <Button disabled={!answered} loading={submit.isPending} onClick={() => (missing ? setAsking(true) : check())}>Check my answers</Button>
      )}
      <Modal open={asking} onClose={() => setAsking(false)} size="sm" title={`${missing} question${missing === 1 ? ' is' : 's are'} unanswered`}
        footer={<><Button variant="ghost" onClick={() => setAsking(false)}>Keep answering</Button><Button onClick={check}>Check anyway</Button></>}>
        <p className="m-0 text-muted">Only the questions you answered are checked. The lesson is ticked when you get all of them right.</p>
      </Modal>
    </Card>
  );
}

/** The subject being read, and the way to the others. */
export function SubjectPicker({ subject, name }) {
  const navigate = useNavigate();
  const subjects = useStudySubjects().data ?? [];
  return (
    <label className="relative flex h-9 items-center gap-2 rounded-[10px] border border-line bg-fill px-3 text-[14px] font-semibold transition-colors focus-within:border-accent hover:border-line-strong">
      <span className="sr-only">Subject</span>
      <span aria-hidden="true">{subjects.find((s) => s.slug === subject)?.icon ?? '📘'}</span>
      <span aria-hidden="true" className="min-w-0 grow truncate">{name}</span>
      <ChevronsUpDown size={14} aria-hidden="true" className="shrink-0 text-subtle" />
      <select value={subject} onChange={(e) => navigate(`/study/${e.target.value}`)} className="absolute inset-0 w-full cursor-pointer opacity-0">
        {!subjects.some((s) => s.slug === subject) && <option value={subject}>{name}</option>}
        {subjects.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
      </select>
    </label>
  );
}

function Progress({ passed, total }) {
  return (
    <div>
      <p className="m-0 flex justify-between text-[12.5px] text-muted"><span>{total} {total === 1 ? 'lesson' : 'lessons'}</span><span className="tabular-nums">{passed} {passed === 1 ? 'check' : 'checks'} passed</span></p>
      <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-pill bg-fill-2"><span className="block h-full rounded-pill bg-fg" style={{ width: `${total ? (passed / total) * 100 : 0}%` }} /></div>
    </div>
  );
}

function Lesson({ t, name, chapter, onPass }) {
  const { hash } = useLocation();
  const body = useMemo(() => withoutTitle(t.content), [t.content]);
  const parts = useMemo(() => [...outline(body), ...(t.mcqs?.length ? [{ id: 'check', label: 'Check yourself' }] : [])], [body, t.mcqs]);
  // a link to one section arrives before the lesson does
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <PageHeader className="mb-5" crumbs={[['Library', '/library'], ['CS fundamentals', '/study'], [name]]} title={tidy(t.name)} lead={chapter} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 @min-[900px]:grid-cols-[minmax(0,1fr)_224px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card><div className="mx-auto max-w-[820px] [&>:first-child]:mt-0"><Markdown anchors text={body} /></div></Card>
          {t.mcqs?.length > 0 && <Quiz topic={t} onPass={onPass} />}
        </div>
        {parts.length > 1 && <aside className="sticky top-[94px] hidden @min-[900px]:block"><Outline items={parts} /></aside>}
      </div>
    </>
  );
}

export function StudyTopicPage() {
  const { subject, topic } = useParams();
  const contents = useStudyContents(subject);
  const q = useStudyTopic(topic);
  const warm = useWarmStudyTopic();
  const [ticks, tick] = useReducer((n) => n + 1, 0); // a passed check is stored outside React
  const chapters = contents.data?.chapters;
  const groups = useMemo(() => (chapters ?? []).map((c, i) => {
    const items = c.topics.map((t) => ({ slug: t.slug, to: `/study/${subject}/${t.slug}`, label: tidy(t.name), done: lessons.passed(t.slug) }));
    // most chapters are one lesson: the chapter itself is the link
    return items.length === 1 ? { id: c.id, number: i + 1, items: [{ ...items[0], label: tidy(c.name) }] } : { id: c.id, number: i + 1, title: tidy(c.name), items };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }).filter((g) => g.items.length), [chapters, subject, ticks]);
  const all = groups.flatMap((g) => g.items);
  const next = all[all.findIndex((t) => t.slug === topic) + 1]?.slug;
  const ready = q.isSuccess;
  useEffect(() => {
    if (!ready) return;
    lastLesson.set(subject, topic);
    warm(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, subject, topic, next]);
  const name = contents.data?.name ?? q.data?.chapter?.subject?.name ?? 'Lessons';
  const group = groups.find((g) => g.items.some((t) => t.slug === topic));
  const chapter = group && `Chapter ${group.number}: ${group.title ?? group.items[0].label}`;

  return (
    <Reader
      title={name}
      groups={groups}
      current={topic}
      top={<SubjectPicker subject={subject} name={name} />}
      status={contents.isError
        ? <p className="m-0 text-[13px] text-muted">The list of lessons did not load. <button type="button" onClick={() => contents.refetch()} className="cursor-pointer font-semibold text-accent-text underline underline-offset-4">Try again</button></p>
        : contents.isPending ? <Skeleton className="h-8" /> : <Progress passed={all.filter((t) => t.done).length} total={all.length} />}
      onAim={(t) => warm(t.slug)}
      end={{ to: '/study', label: 'Choose another subject' }}
    >
      <Query q={q}>{(t) => <Lesson key={t.slug} t={t} name={name} chapter={chapter} onPass={tick} />}</Query>
    </Reader>
  );
}
