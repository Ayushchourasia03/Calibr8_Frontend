import { useState } from 'react';
import { Link } from 'react-router';
import { CalendarCheck, Check, ChevronRight, Coins, Info, Layers, List as ListIcon, Lock, Play, RefreshCw, Settings, ShieldCheck, Snowflake, Star, Video, Zap } from 'lucide-react';
import { useDaily, useMe, useRevision, useTopics } from '@/api/hooks';
import { LEVEL_LABEL } from '@/config';
import { tierProgress } from '@/lib/scoring';
import { USE_MOCKS } from '@/api/client';
import { cn, fmt } from '@/lib/utils';
import { Banner, Button, Card, CardHead, DiffTag, ErrorState, Eyebrow, Icon, IconBox, PageHeader, PageSkeleton, SectionHead, Stat, Status, Tag, TierBadge, TierTrack } from '@/components/ui';
import { WeekStrip } from '@/components/layout/WeekStrip';
import { LevelPickerModal } from '@/components/modals/LevelPickerModal';
import { DailyPractice, useDailyCs } from './DailyPractice';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function ConceptChain({ chain }) {
  return (
    <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0" aria-label="Concept chain">
      {chain.map((c, i) => (
        <li key={c.name} className="flex items-center gap-1.5">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-[12.5px] font-semibold',
              c.state === 'done' && 'border-success/40 bg-success-bg text-success',
              c.state === 'current' && 'border-accent bg-fill-2 text-fg ring-3 ring-accent/18',
              c.state === 'next' && 'border-line text-muted',
            )}
            aria-current={c.state === 'current' ? 'step' : undefined}
          >
            {c.state === 'done' && <Check size={13} aria-hidden="true" />}
            {c.name}
          </span>
          {i < chain.length - 1 && <span className="h-px w-4 bg-line-strong" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
}

/** Every daily question is calibrated to a 70% chance of success, which is where the needle rests. */
function DialArt() {
  return (
    <svg className="card-dial" viewBox="0 0 200 200" fill="none" stroke="currentColor" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => <line key={i} x1="100" y1="10" x2="100" y2={i % 9 ? 17 : 24} strokeWidth={i % 9 ? 1.2 : 2.4} transform={`rotate(${-135 + i * 10} 100 100)`} />)}
      <path d="M50.5 149.5 A70 70 0 1 1 156.6 58.9" strokeWidth="7" strokeLinecap="round" />
      <g className="cd-needle"><line x1="100" y1="108" x2="100" y2="42" strokeWidth="5" strokeLinecap="round" /><circle cx="100" cy="100" r="8" fill="currentColor" stroke="none" /></g>
    </svg>
  );
}

function DailyCard({ daily }) {
  const r = daily.result;
  return (
    <Card variant="feature" className="overflow-hidden p-7 max-sm:p-5" aria-labelledby="dq-t">
      <DialArt />
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <Eyebrow icon={CalendarCheck} className="mb-0">Daily question</Eyebrow>
        {daily.done ? <Tag tone="ok"><Check size={13} aria-hidden="true" /> Done today</Tag> : <Tag tone="accent">+{daily.reward?.coins ?? 2} coins · keeps your streak</Tag>}
      </div>
      <h2 id="dq-t" className="mt-2 text-[26px] tracking-[-0.03em]">{daily.title}</h2>
      <div className="mt-3 mb-5.5 flex flex-wrap items-center gap-4.5 text-sm text-muted">
        <span className="inline-flex items-center gap-1.5"><Layers size={15} aria-hidden="true" />{daily.topic}</span>
        <DiffTag difficulty={daily.difficulty} />
        <span className="inline-flex items-center gap-1.5"><Star size={15} aria-hidden="true" />{daily.points ? `${daily.points} points` : 'Full points on your first solve'}</span>
        {daily.done && r && <span className="inline-flex items-center gap-1.5"><Coins size={15} aria-hidden="true" />+{r.coins} coins</span>}
        {r?.verified && <span className="inline-flex items-center gap-1.5"><ShieldCheck size={15} aria-hidden="true" />Verified</span>}
      </div>
      {daily.chain?.length > 0 && <ConceptChain chain={daily.chain} />}
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-5">
        {daily.done ? (
          <>
            <div className="min-w-[240px] flex-1"><b>Ready for more?</b><p className="m-0 text-[13px] text-muted">Keep the momentum with another problem. Every first solve adds points and rating.</p></div>
            {daily.stretch?.[0] ? <Button to={`/problems/${daily.stretch[0].problemId}`}><Zap size={16} aria-hidden="true" /> Take a stretch question</Button> : <Button to="/problems"><Zap size={16} aria-hidden="true" /> Pick another problem</Button>}
          </>
        ) : (
          <>
            <div className="min-w-[240px] flex-1"><b>Ready when you are</b><p className="m-0 text-[13px] text-muted">It opens in relaxed mode; switch to strict inside to prove it. A new question arrives at midnight (India time).</p></div>
            <Button to={`/problems/${daily.problemId}`}>Open question</Button>
          </>
        )}
      </div>
    </Card>
  );
}

const TIERS_INFO = [
  ['Tier 1', 'Brute force', 'Small inputs: is it correct?'],
  ['Tier 2', 'Better', 'Medium inputs: is it efficient?'],
  ['Tier 3', 'Optimal', 'Large inputs: is it the best approach?'],
];

/** How every submission is judged, explained once here instead of on every problem. */
function JudgingCard() {
  return (
    <Card>
      <h3 className="m-0 text-[17px]">How solutions are judged</h3>
      <ol className="mt-3 mb-0 flex list-none flex-col gap-1.5 p-0">
        {TIERS_INFO.map(([tier, name, note], i) => (
          <li key={tier} className="flex items-center gap-2.5 rounded-md bg-fill px-2.5 py-1.5">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-grad font-display text-[13px] font-extrabold text-on-accent" style={{ opacity: 0.55 + i * 0.22 }}>{i + 1}</span>
            <span className="min-w-0">
              <b className="block text-[13.5px] leading-tight">{name}</b>
              <span className="block text-[12px] text-muted">{note}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2.5 mb-0 text-[12.5px] text-muted">Each tier runs bigger tests than the last. Clear all three for full points and a rating gain on your first solve.</p>
    </Card>
  );
}

export function TodayPage() {
  const me = useMe().data;
  const daily = useDaily();
  const topics = useTopics();
  const revision = useRevision();
  const [levelsOpen, setLevelsOpen] = useState(false);
  useDailyCs(); // starts with the daily question instead of after it; DailyPractice reads the same query
  if (daily.isError) return <ErrorState error={daily.error} onRetry={daily.refetch} />;
  if (!me || daily.isPending) return <PageSkeleton />;
  const d = daily.data;
  const tp = tierProgress(me.rating);
  const recent = d.history?.filter((h) => h.istDate !== d.istDate).slice(0, 3);
  const due = revision.data?.queue.filter((r) => r.due === 'today').length ?? 0;
  const weak = (topics.data ?? []).filter((t) => t.health === 'weak' || t.health === 'better').sort((a, b) => a.rating - b.rating).slice(0, 4);
  const dateLabel = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <PageHeader
        eyebrow={dateLabel}
        title={`${greeting()}, ${me.firstName}`}
        lead={d.done ? 'Your daily question is done. Keep going while you are warm.' : 'Your daily question is ready. Solve it today to keep your streak.'}
        actions={<><Button variant="ghost" onClick={() => setLevelsOpen(true)}><Settings size={16} aria-hidden="true" /> Your levels</Button><Button to="/problems"><ListIcon size={16} aria-hidden="true" /> Browse problems</Button></>}
      />
      {me.calibrating && (
        <Banner className="mb-4">Calibrating: day {me.calibrationDay} of about 15. Your tier is revealed once your score passes the threshold. <Link to="/reveal">Preview the reveal</Link></Banner>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          <DailyCard daily={d} />

          <DailyPractice />

          <Card pad="sm" className="flex flex-wrap items-center gap-3">
            <b className="mr-auto text-[15px]">Keep learning</b>
            {due > 0 && <Button size="sm" variant="soft" to="/revise"><RefreshCw size={15} aria-hidden="true" /> {due} to revise</Button>}
            <Button size="sm" variant="soft" to="/study"><Video size={15} aria-hidden="true" /> CS fundamentals lessons</Button>
            <Button size="sm" variant="ghost" to="/library">Topics in order</Button>
          </Card>

          {recent?.length > 0 && (
            <section aria-labelledby="hist-t">
              <SectionHead id="hist-t" title="Recent daily questions"><Link to="/problems" className="inline-flex items-center gap-1">All problems <ChevronRight size={14} aria-hidden="true" /></Link></SectionHead>
              <div className="grid gap-3 md:grid-cols-3">
                {recent.map((h) => (
                  <Card key={h.istDate} pad="sm" to={`/problems/${h.problemId}`}>
                    <div className="flex items-center justify-between"><Tag tone={h.completed ? 'ok' : 'warn'}>{h.completed ? 'Solved' : 'Missed'}</Tag><span className="text-xs text-muted">{new Date(`${h.istDate}T12:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></div>
                    <h4 className="mt-3 mb-0">{h.title}</h4>
                    <p className="m-0 text-[13px] text-muted">{LEVEL_LABEL[h.difficulty] ?? h.difficulty}{h.topic ? ` · ${h.topic}` : ''}</p>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {d.stretch?.length > 0 && <section aria-labelledby="st-t">
            <SectionHead id="st-t" title="Stretch chain"><span>Solve one and the next appears</span></SectionHead>
            <div className="grid gap-3 md:grid-cols-3">
              {d.stretch.map((s) => (
                <div key={s.n} className={cn('flex items-center gap-3 rounded-md border border-line bg-card-2 p-3', !s.unlocked && 'opacity-55')}>
                  <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-fill-2 text-[13px] font-bold text-accent-text">{s.unlocked ? s.n : <Lock size={14} aria-label="Locked" />}</span>
                  <div className="min-w-0 grow"><b className="block truncate">{s.unlocked ? s.title : 'Next in chain'}</b><span className="text-[13px] text-muted">{s.unlocked ? `${s.topic} · ${LEVEL_LABEL[s.difficulty]}` : `Appears after #${s.n - 1}`}</span></div>
                  {s.unlocked && <Button size="sm" to={`/problems/${s.problemId}`}>Open</Button>}
                </div>
              ))}
            </div>
          </section>}

          {!d.history && <section aria-labelledby="rv-t">
            <SectionHead id="rv-t" title="Revise"><Link to="/revise" className="inline-flex items-center gap-1">Revision queue <ChevronRight size={14} aria-hidden="true" /></Link></SectionHead>
            <div className="grid gap-3 md:grid-cols-3">
              {revision.data?.queue.slice(0, 3).map((r) => (
                <Card key={r.problemId} pad="sm" to={`/problems/${r.problemId}`}>
                  <div className="flex items-center justify-between"><Tag tone={r.due === 'today' ? 'warn' : 'default'}>{r.due === 'today' ? 'Due today' : r.due}</Tag><span className="text-xs text-muted">{r.interval}-day review</span></div>
                  <h4 className="mt-3 mb-0">{r.title}</h4>
                  <p className="m-0 text-[13px] text-muted">{r.topic} · last result {r.last}</p>
                </Card>
              ))}
            </div>
          </section>}

          {weak.length > 0 && <section aria-labelledby="ws-t">
            <SectionHead id="ws-t" title="Weak spots"><Link to="/revise?tab=weak" className="inline-flex items-center gap-1">Dashboard <ChevronRight size={14} aria-hidden="true" /></Link></SectionHead>
            <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
              {weak.map((t) => (
                <li key={t.slug} className="flex items-center gap-3 rounded-lg border border-line bg-card p-3.5">
                  <IconBox size="sm"><Icon name={t.icon} size={15} /></IconBox>
                  <div className="min-w-0 grow"><b className="block truncate">{t.name}</b><div className="flex items-center gap-1.5 text-[13px] whitespace-nowrap text-muted"><Status health={t.health} /><span className="tabular-nums" title="Topic rating">· {fmt(t.rating)}</span></div></div>
                  <Button size="sm" variant="soft" to={`/library/${t.slug}`}>Practise</Button>
                </li>
              ))}
            </ul>
          </section>}
        </div>

        <aside className="flex flex-col gap-4" aria-label="Your progress">
          <Card>
            <CardHead as="h3" title="This week" />
            <WeekStrip />
            <p className="mt-4 mb-0 flex items-center gap-1.5 text-[13px] text-muted">{me.freezes > 0 ? <><Snowflake size={14} aria-hidden="true" /> {me.freezes} streak freezes left.</> : <>Longest streak: <b className="text-fg">{me.longestStreak} days</b></>}</p>
          </Card>
          <Card>
            <CardHead as="h3" title="Your progress"><TierBadge tier={tp.rank.name} /></CardHead>
            <div className="mb-4 grid grid-cols-3 gap-3">
              <Stat size="sm" label="Score" value={fmt(me.score)} delta={me.scoreWeek ? `+${me.scoreWeek} this week` : undefined} />
              <Stat size="sm" label="Rating" value={fmt(me.rating)} />
              <Stat size="sm" label="Coins" value={fmt(me.coins)} delta={me.coinsEarnedToday ? `+${me.coinsEarnedToday} today` : undefined} />
            </div>
            <TierTrack current={tp.rank.name} progress={tp.progress} />
            {tp.next && <p className="mt-3 mb-0 text-[13px] text-muted">Next tier: {tp.next.name}, at a rating of <b className="text-fg">{fmt(tp.next.min)}</b></p>}
            {me.demotionShieldDays > 0 && <p className="mt-2 mb-0 text-[13px] text-muted">Demotion shield: {me.demotionShieldDays} days left.</p>}
          </Card>
          <Card>
            <CardHead as="h3" title="Your levels"><button type="button" className="cursor-pointer text-[13px] font-semibold text-accent-text" onClick={() => setLevelsOpen(true)}>Edit</button></CardHead>
            <ul className="m-0 list-none p-0">
              {(topics.data ?? []).filter((t) => t.chosen !== false).slice(0, 5).map((t) => (
                <li key={t.slug} className="flex items-center gap-2.5 border-b border-line py-2 text-[14px] last:border-b-0">
                  <span className="grow truncate">{t.name}</span>
                  <Status health={t.health} />
                  <Tag tone={t.level}>{LEVEL_LABEL[t.level]}</Tag>
                </li>
              ))}
            </ul>
          </Card>
          <JudgingCard />
          {d.nextVideo && <Card variant="feature">
            <div className="flex items-center gap-3"><IconBox grad><Video size={18} aria-hidden="true" /></IconBox><div><b>Up next: {d.nextVideo.title}</b><p className="m-0 text-[13px] text-muted">{d.nextVideo.minutes}-minute concept video before your next idea.</p></div></div>
            <Button variant="soft" block className="mt-3" to={`/videos/${d.nextVideo.topic}`}><Play size={15} aria-hidden="true" /> Watch</Button>
          </Card>}
          {USE_MOCKS && <p className="flex items-center gap-1.5 text-xs text-subtle"><Info size={13} aria-hidden="true" /> Numbers are sample data from the mock API.</p>}
        </aside>
      </div>
      <LevelPickerModal open={levelsOpen} onClose={() => setLevelsOpen(false)} />
    </>
  );
}
