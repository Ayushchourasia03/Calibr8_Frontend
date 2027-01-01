import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Award, BookOpen, Check, Code2, Info, Lock, Pause, Play } from 'lucide-react';
import { useAllProblems, useVideo, useVideoCheck } from '@/api/hooks';
import { VIDEO } from '@/config';
import { problemsInTopic } from '@/lib/topics';
import { problemHref } from '@/features/problems';
import { cn, duration as fmtTime } from '@/lib/utils';
import { Banner, Button, Card, CardHead, PageHeader, PreviewNote, Query, Segmented, Tag } from '@/components/ui';
import { useWatchTracking } from './useWatchTracking';
import { useSignInGate } from '@/hooks';

function Player({ v }) {
  const [videoEl, setVideoEl] = useState(null); // callback ref so the hook sees the element
  const w = useWatchTracking({ topic: v.topic, duration: v.duration, initialSegments: v.segments, videoEl });
  const chapter = [...v.chapters].reverse().find(([, t]) => w.time >= t) ?? v.chapters[0];
  return (
    <>
      <div className="relative grid aspect-video place-items-center overflow-hidden rounded-lg border border-line-strong bg-[#05070f] text-white" role="region" aria-label="Video player"
        style={{ backgroundImage: 'radial-gradient(500px 260px at 25% 30%, color-mix(in srgb, var(--accent) 40%, transparent), transparent 70%), radial-gradient(400px 260px at 80% 75%, color-mix(in srgb, var(--accent-3) 35%, transparent), transparent 70%)' }}>
        {v.src ? (
          <video ref={setVideoEl} src={v.src} className="absolute inset-0 size-full" playsInline controls={false} disablePictureInPicture controlsList="nodownload noplaybackrate">
            {v.captions && <track kind="captions" src={v.captions} srcLang="en" label="English" default />}
          </video>
        ) : (
          <div className="p-5 text-center">
            <span className="text-xs font-bold tracking-[0.09em] text-[#bcd8ff] uppercase">Chapter {v.chapters.indexOf(chapter) + 1} of {v.chapters.length}</span>
            <h3 className="mt-1 text-[clamp(20px,3vw,34px)] tracking-tight">{chapter[0]}</h3>
            <p className="opacity-80">The video is being recorded. Press play to see how the lesson is paced.</p>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-3 bg-[linear-gradient(transparent,rgba(0,0,0,.75))] px-4 py-3 text-[13px]">
          <button type="button" onClick={w.playing ? w.pause : w.play} aria-label={w.playing ? 'Pause' : 'Play'} className="grid size-10 cursor-pointer place-items-center rounded-full bg-white text-[#0a1530]">
            {w.playing ? <Pause size={16} fill="currentColor" aria-hidden="true" /> : <Play size={16} fill="currentColor" className="ml-0.5" aria-hidden="true" />}
          </button>
          <span className="tabular-nums">{fmtTime(w.time)} / {fmtTime(v.duration)}</span>
          <div className="relative h-1.5 flex-[1_1_200px] cursor-not-allowed overflow-hidden rounded-full bg-white/22" title="Seeking ahead is turned off" role="progressbar" aria-valuenow={Math.round((w.time / v.duration) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Playback position, seeking disabled">
            <i className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${(w.time / v.duration) * 100}%` }} />
          </div>
          <Segmented size="sm" label="Playback speed" value={w.speed} onChange={w.setSpeed} options={VIDEO.speeds.map((s) => ({ value: s, label: `${s}×` }))} className="border-white/20 bg-white/12 [&_label]:text-white/80 [&_label:has(input:checked)]:bg-white [&_label:has(input:checked)]:text-[#0a1530]" />
        </div>
      </div>
      <Banner icon={Info}><span className="text-[13px]">Seeking ahead is off and the video pauses when you switch tabs. It counts as watched at 90% coverage; the short check below then earns the completion tag.</span></Banner>
      <Card>
        <CardHead as="h3" title="Watched so far"><b>{Math.round(w.coverage * 100)}%</b></CardHead>
        <div className="relative h-3.5 overflow-hidden rounded-full bg-fill-2" aria-label="Watched segments" role="img">
          {w.segments.map(([a, b], i) => <i key={i} className="absolute inset-y-0 bg-grad" style={{ left: `${(a / v.duration) * 100}%`, width: `${((b - a) / v.duration) * 100}%` }} />)}
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-muted"><span>0:00</span><span>Needs 90% to unlock the check</span><span>{fmtTime(v.duration)}</span></div>
      </Card>
      <Check_ v={v} unlocked={w.watched} />
      <Chapters v={v} time={w.time} />
    </>
  );
}

function Check_({ v, unlocked }) {
  const check = useVideoCheck();
  const gate = useSignInGate();
  const [answers, setAnswers] = useState({});
  const done = check.data?.passed;
  return (
    <Card aria-labelledby="cc-t">
      <CardHead title="Comprehension check">{done ? <Tag tone="ok"><Award size={13} aria-hidden="true" /> Completion tag earned</Tag> : !unlocked && <Tag><Lock size={13} aria-hidden="true" /> Opens at 90%</Tag>}</CardHead>
      <p className="text-[13px] text-muted">Passing gives the completion tag; without it the next stage stays incomplete. A retry opens after a short wait.</p>
      <fieldset disabled={!unlocked || done} className={cn(!unlocked && 'opacity-60')}>
        {v.check.map((q, qi) => (
          <fieldset key={q.id} className="mb-5">
            <legend className="mb-3 font-semibold">{qi + 1}. {q.prompt}</legend>
            <div className="grid gap-2">
              {q.options.map((o, i) => (
                <label key={o} className={cn('flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 has-focus-visible:outline-3 has-focus-visible:outline-accent-2', answers[q.id] === i ? 'border-accent bg-fill-2' : 'border-line-strong bg-card-2')}>
                  <input type="radio" name={q.id} className="sr-only" checked={answers[q.id] === i} onChange={() => setAnswers((a) => ({ ...a, [q.id]: i }))} />
                  <span className="grid size-7 place-items-center rounded-[8px] bg-fill-2 font-mono text-xs font-bold text-accent-text">{String.fromCharCode(65 + i)}</span>{o}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </fieldset>
      {check.data && !check.data.passed && <Banner tone="danger" className="mb-3">Not yet. You can retry in {check.data.retryInSeconds} seconds.</Banner>}
      {done && <Banner tone="success" icon={Check} className="mb-3">Passed. The next stage of your track is now complete.</Banner>}
      <Button disabled={!unlocked || done || Object.keys(answers).length < v.check.length} loading={check.isPending} onClick={gate(() => check.mutate({ topic: v.topic, answers }))}>Submit answers</Button>
    </Card>
  );
}

function Chapters({ v, time }) {
  return (
    <Card>
      <CardHead as="h3" title="Chapters" />
      <ol className="m-0 list-none p-0">
        {v.chapters.map(([name, t], i) => {
          const end = v.chapters[i + 1]?.[1] ?? v.duration;
          const state = time >= end ? 'done' : time >= t ? 'current' : 'next';
          return (
            <li key={name} className="m-0 flex items-center gap-3 border-b border-line py-2.5 last:border-b-0" aria-current={state === 'current' ? 'step' : undefined}>
              <span className={cn('grid size-7 place-items-center rounded-full text-xs font-bold', state === 'done' ? 'bg-success text-[#04140c]' : state === 'current' ? 'bg-grad text-on-accent' : 'border border-line-strong text-muted')}>{state === 'done' ? <Check size={13} aria-hidden="true" /> : i + 1}</span>
              <span className="grow font-medium">{name}</span><span className="text-[13px] text-muted tabular-nums">{fmtTime(t)}</span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

export function VideoPage() {
  const { topic } = useParams();
  const q = useVideo(topic);
  const windowProblems = problemsInTopic('sliding-window', useAllProblems().data?.items);
  const next = windowProblems.find((p) => p.status !== 'solved') ?? windowProblems[0];
  return (
    <Query q={q}>
      {(v) => v.soon ? (
        <>
          <PageHeader crumbs={[['Library', '/library'], ['Concept videos'], [v.title]]} title={v.title} />
          <Card className="max-w-2xl">
            <CardHead title="This video is being recorded" />
            <p className="text-muted">Concept videos are short, and end with a quick check. Until this one is ready, read a lesson or practise the topic.</p>
            <div className="mt-4 flex flex-wrap gap-2"><Button to="/algorithms"><BookOpen size={16} aria-hidden="true" /> Algorithm lessons</Button><Button variant="ghost" to="/library">Back to the Library</Button></div>
          </Card>
        </>
      ) : (
        <>
          <PageHeader crumbs={[['Library', '/library'], ['Sliding window and two pointers', '/library/sliding-window'], ['Video']]} title={v.title} lead="A short concept video with a quick check at the end." />
          <PreviewNote title="Coming soon: a preview of the player">The recording is not here yet. Progress and the completion tag below are examples and are not saved.</PreviewNote>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="flex flex-col gap-4"><Player v={v} /></div>
            <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
              <Card><CardHead as="h3" title="After this" />
                {next && <Link to={problemHref(next)} className="flex items-center gap-2 font-semibold no-underline"><Code2 size={15} aria-hidden="true" /> {next.title}</Link>}
                <Link to="/algorithms/sliding-window" className="mt-2 flex items-center gap-2 font-semibold no-underline"><BookOpen size={15} aria-hidden="true" /> Sliding window lesson</Link>
              </Card>
            </aside>
          </div>
        </>
      )}
    </Query>
  );
}
