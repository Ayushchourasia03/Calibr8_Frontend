import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, X } from 'lucide-react';
import { useStudyChapterTopics, useStudySubject, useStudySubjects, useStudySubmit, useStudyTopic } from '@/api/hooks';
import { useSignInGate } from '@/hooks';
import { lessons } from '@/lib/localData';
import { cn } from '@/lib/utils';
import { Banner, Button, Card, CardHead, IconBox, Markdown, Modal, PageHeader, Query, Tag } from '@/components/ui';

const ACRONYMS = { er: 'ER', dbms: 'DBMS', oop: 'OOP', oops: 'OOPs', sql: 'SQL', acid: 'ACID', nosql: 'NoSQL', postgresql: 'PostgreSQL', os: 'OS', cpu: 'CPU', io: 'I/O', tcp: 'TCP', udp: 'UDP', ip: 'IP', http: 'HTTP', https: 'HTTPS', dns: 'DNS', osi: 'OSI', lan: 'LAN', wan: 'WAN', api: 'API', apis: 'APIs', cap: 'CAP', uml: 'UML', solid: 'SOLID', cn: 'CN' };
/** The API title-cases slugs ("Er Model", "Transactions And Acid"); restore acronyms and small words. */
const tidy = (name = '') => name.replace(/[A-Za-z]+/g, (w, at) => ACRONYMS[w.toLowerCase()] ?? (at > 0 && /^(And|Of|The|In|To|For|With|Vs)$/.test(w) ? w.toLowerCase() : w));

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
      <p className="m-0 text-[13px] text-muted">{s.description}</p>
    </Card>
  );
}

function Chapter({ subject, c, number, open, onToggle }) {
  const topics = useStudyChapterTopics(c.id, open);
  return (
    <Card pad="none">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full cursor-pointer items-center gap-3 px-5 py-4 text-left">
        <span className="font-mono text-[13px] font-bold text-subtle">{String(number).padStart(2, '0')}</span>
        <b className="grow">{tidy(c.name)}</b>
        <Tag>{c._count?.topics ?? 0} {c._count?.topics === 1 ? 'lesson' : 'lessons'}</Tag>
        <ChevronRight size={16} className={cn('shrink-0 transition-transform', open && 'rotate-90')} aria-hidden="true" />
      </button>
      {open && (
        <ul className="m-0 list-none border-t border-line p-0">
          {topics.isPending && <li className="px-5 py-3 text-[13px] text-muted">Loading…</li>}
          {topics.data?.map((t) => (
            <li key={t.id} className="border-b border-line last:border-b-0">
              <Link to={`/study/${subject}/${t.slug}`} className="flex items-center gap-3 px-5 py-3 text-fg no-underline hover:bg-fill">
                {lessons.passed(t.slug) ? <Check size={15} className="text-success" aria-hidden="true" /> : <BookOpen size={15} className="text-accent-text" aria-hidden="true" />}
                <span className="grow">{tidy(t.name)}{lessons.passed(t.slug) && <span className="ml-2 text-[12px] font-semibold text-success">Check passed</span>}</span>
                <ChevronRight size={15} className="text-subtle" aria-hidden="true" />
              </Link>
            </li>
          ))}
          {topics.data?.length === 0 && <li className="px-5 py-3 text-[13px] text-muted">No lessons published yet.</li>}
        </ul>
      )}
    </Card>
  );
}

export function StudySubjectPage() {
  const { subject } = useParams();
  const q = useStudySubject(subject);
  const [open, setOpen] = useState(null);
  return (
    <Query q={q}>
      {(s) => (
        <>
          <PageHeader crumbs={[['Library', '/library'], ['CS fundamentals', '/study'], [s.name]]} title={s.name} lead={s.description} />
          <div className="grid gap-3">
            {s.chapters.map((c, i) => <Chapter key={c.id} subject={subject} c={c} number={i + 1} open={open === c.id} onToggle={() => setOpen(open === c.id ? null : c.id)} />)}
          </div>
        </>
      )}
    </Query>
  );
}

function Quiz({ topic }) {
  const submit = useStudySubmit();
  const gate = useSignInGate();
  const [answers, setAnswers] = useState({});
  const graded = Object.fromEntries((submit.data?.result ?? []).map((r) => [r.mcqId, r]));
  const answered = Object.keys(answers).length;
  const missing = topic.mcqs.length - answered;
  const [asking, setAsking] = useState(false);
  const check = gate(() => {
    setAsking(false);
    submit.mutate({ slug: topic.slug, answers }, { onSuccess: (r) => { if (r.score === topic.mcqs.length) lessons.pass(topic.slug); } });
  });
  return (
    <Card aria-labelledby="quiz-t">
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

/** The lessons on either side of this one in its chapter. */
function Neighbours({ subject, topic }) {
  const list = useStudyChapterTopics(topic.chapter?.id).data ?? [];
  const at = list.findIndex((x) => x.slug === topic.slug);
  const [prev, next] = at < 0 ? [] : [list[at - 1], list[at + 1]];
  return (
    <nav aria-label="Lessons in this chapter" className="flex flex-wrap justify-between gap-2">
      {prev ? <Button variant="ghost" to={`/study/${subject}/${prev.slug}`}><ArrowLeft size={15} aria-hidden="true" /> {prev.name}</Button> : <span />}
      {next ? <Button variant="soft" to={`/study/${subject}/${next.slug}`}>{next.name} <ArrowRight size={15} aria-hidden="true" /></Button> : <Button variant="soft" to={`/study/${subject}`}>Choose the next chapter <ArrowRight size={15} aria-hidden="true" /></Button>}
    </nav>
  );
}

export function StudyTopicPage() {
  const { subject, topic } = useParams();
  const q = useStudyTopic(topic);
  return (
    <Query q={q}>
      {(t) => (
        <>
          <PageHeader crumbs={[['Library', '/library'], ['CS fundamentals', '/study'], [t.chapter?.subject?.name ?? subject, `/study/${subject}`], [tidy(t.name)]]} title={tidy(t.name)} />
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="flex min-w-0 flex-col gap-4">
              <Card className="[&_h2:first-child]:mt-0"><Markdown text={t.content} /></Card>
              {t.mcqs?.length > 0 && <Quiz key={t.slug} topic={t} />}
              <Neighbours subject={subject} topic={t} />
            </div>
            <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
              <Card>
                <div className="flex items-center gap-3"><IconBox><BookOpen size={18} aria-hidden="true" /></IconBox><div><b>{t.chapter?.subject?.name}</b><p className="m-0 text-[13px] text-muted">{tidy(t.chapter?.name)}</p></div></div>
                <Button variant="ghost" block className="mt-4" to={`/study/${subject}`}>All chapters</Button>
              </Card>
            </aside>
          </div>
        </>
      )}
    </Query>
  );
}
