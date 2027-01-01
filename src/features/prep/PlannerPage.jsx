import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, ArrowRight, CalendarClock, CalendarDays, Check, ChevronDown, Clock, Coffee, Pencil, Plus, Trash2, Wand2, X } from 'lucide-react';
import { useProblems } from '@/api/hooks';
import { studyPlan } from '@/lib/localData';
import { cn } from '@/lib/utils';
import { Banner, Button, Card, Input, PageHeader, ProgressBar, Select, Stat, useToast } from '@/components/ui';
import { usePrepProgress } from './progress';
import { DAYS, DEFAULT_PLAN, SUBJECTS, addDays, buildSchedule, daysBetween, hm, hoursToFinishBy, iso, shareHours, subjectsFor, toDate } from './planner';

const today = () => iso(new Date());
const dateLabel = (s, opts = { day: 'numeric', month: 'short' }) => toDate(s).toLocaleDateString('en-IN', opts);
const longDate = (s) => dateLabel(s, { day: 'numeric', month: 'long', year: 'numeric' });
const dayCount = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;
const sum = (a) => a.reduce((x, y) => x + y, 0);
const START_HOURS = { week: 2, end: 4 };

const totalsOf = (hours) => DAYS.map((_, d) => sum(Object.values(hours ?? {}).map((h) => h[d] ?? 0)));

/** Ticked in the study plans, or solved in the problem bank. Ready once the bank has answered. */
function useDone() {
  const { done, toggle } = usePrepProgress();
  const q = useProblems({});
  const bank = useMemo(() => new Map((q.data?.items ?? []).map((p) => [p.id, p])), [q.data]);
  const all = useMemo(() => {
    const s = new Set(done);
    bank.forEach((p) => p.status === 'solved' && s.add(`q:${p.id}`));
    return s;
  }, [done, bank]);
  return { done: all, toggle, bank, ready: !q.isPending };
}

/**
 * The plan is laid out from what was done when the day began, so today's list keeps still while you
 * tick it. Tomorrow it is laid out again, and anything missed moves forward by itself.
 */
function morningOf(plan, done) {
  return plan?.morning?.date === today() ? new Set(plan.morning.done) : done;
}

/* ---------------- setup ---------------- */

function HourCell({ value, onChange, label }) {
  return (
    <input
      type="number" inputMode="decimal" min="0" max="12" step="0.5" aria-label={label} value={value || ''} placeholder="0"
      onChange={(e) => onChange(Math.max(0, Math.min(12, Math.round((Number(e.target.value) || 0) * 2) / 2)))}
      className={cn('h-10 w-full min-w-0 rounded-sm border text-center text-[14px] font-semibold tabular-nums transition-colors placeholder:font-normal placeholder:text-subtle hover:border-accent focus:border-accent focus:ring-4 focus:ring-accent/20 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none', value ? 'border-line-strong bg-fill-2' : 'border-line bg-card-2')}
    />
  );
}

function Setup({ draft, setDraft, subjects, done, onSave, onCancel, result }) {
  const [own, setOwn] = useState({ name: '', hours: '' });
  const totals = totalsOf(draft.hours);
  const [quick, setQuick] = useState({ week: totals[0] || START_HOURS.week, end: totals[5] || START_HOURS.end });
  const reshare = (next, perDay = totals) => setDraft({ ...next, hours: shareHours(subjectsFor(next), perDay, done) });

  const pick = (id) => reshare({ ...draft, picked: draft.picked.includes(id) ? draft.picked.filter((x) => x !== id) : [...draft.picked, id] }, sum(totals) ? totals : [...Array(5).fill(quick.week), quick.end, quick.end]);
  const addOwn = (e) => {
    e.preventDefault();
    const hours = Math.min(500, Number(own.hours));
    if (!own.name.trim() || !(hours > 0)) return;
    reshare({ ...draft, custom: [...draft.custom, { id: `own-${Date.now()}`, name: own.name.trim(), hours }] });
    setOwn({ name: '', hours: '' });
  };
  const setHour = (id, day, v) => setDraft({ ...draft, hours: { ...draft.hours, [id]: (draft.hours[id] ?? Array(7).fill(0)).map((h, d) => (d === day ? v : h)) } });

  const late = draft.goal && result.finish && result.finish > draft.goal;
  const need = useMemo(() => (draft.goal && draft.goal >= today() && subjects.length ? hoursToFinishBy(subjects, today(), draft.goal, done) : null), [draft.goal, subjects, done]);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-5">
        <Card aria-labelledby="pl-what">
          <h2 id="pl-what" className="m-0 text-[19px]">What do you want to cover?</h2>
          <ul className="m-0 mt-4 grid list-none gap-2.5 p-0 sm:grid-cols-2">
            {SUBJECTS.map((s) => {
              const on = draft.picked.includes(s.id);
              const I = s.icon;
              return (
                <li key={s.id} className={cn('rounded-md border transition-colors', on ? 'border-line-strong bg-fill' : 'border-line')}>
                  <button type="button" aria-pressed={on} onClick={() => pick(s.id)} className="flex w-full cursor-pointer items-center gap-3 p-3 text-left">
                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-[11px]" style={{ color: s.color, background: `color-mix(in srgb, ${s.color} 16%, transparent)` }}><I size={19} /></span>
                    <span className="min-w-0 grow"><b className="block text-[14.5px]">{s.name}</b><span className="block text-[12.5px] text-muted">{s.note}</span></span>
                    <span aria-hidden="true" className={cn('grid size-[22px] shrink-0 place-items-center rounded-[7px] border-2', on ? 'border-transparent bg-grad text-on-accent' : 'border-line-strong')}>{on && <Check size={14} strokeWidth={3} />}</span>
                  </button>
                  {on && s.sizes && (
                    <div className="px-3 pb-3"><Select aria-label={`${s.name}: how much`} value={draft.sizes[s.id] ?? s.sizes[0].id} onChange={(e) => reshare({ ...draft, sizes: { ...draft.sizes, [s.id]: e.target.value } })}>{s.sizes.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}</Select></div>
                  )}
                </li>
              );
            })}
            {draft.custom.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-md border border-line-strong bg-fill p-3">
                <span className="min-w-0 grow"><b className="block truncate text-[14.5px]">{c.name}</b><span className="text-[12.5px] text-muted">{c.hours} hours in total</span></span>
                <button type="button" aria-label={`Remove ${c.name}`} onClick={() => reshare({ ...draft, custom: draft.custom.filter((x) => x.id !== c.id) })} className="grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:bg-fill-2 hover:text-fg"><Trash2 size={16} aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
          <form onSubmit={addOwn} className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
            <label className="min-w-[160px] flex-1 text-[13px] font-semibold">Something else<Input className="mt-1.5 font-normal" maxLength={40} placeholder="e.g. System design" value={own.name} onChange={(e) => setOwn({ ...own, name: e.target.value })} /></label>
            <label className="w-[104px] text-[13px] font-semibold">Total hours<Input className="mt-1.5 font-normal" type="number" min="1" max="500" placeholder="20" value={own.hours} onChange={(e) => setOwn({ ...own, hours: e.target.value })} /></label>
            <Button type="submit" variant="ghost" disabled={!own.name.trim() || !(Number(own.hours) > 0)}><Plus size={16} aria-hidden="true" /> Add</Button>
          </form>
        </Card>

        <Card aria-labelledby="pl-hours">
          <h2 id="pl-hours" className="m-0 text-[19px]">How many hours can you give?</h2>
          <p className="mt-1 mb-4 text-[13.5px] text-muted">Set your usual day and we share it between subjects. Then change any box you like.</p>
          <div className="flex flex-wrap items-end gap-3 rounded-md bg-fill p-3.5">
            {[['week', 'Monday to Friday'], ['end', 'Saturday, Sunday']].map(([k, l]) => (
              <label key={k} className="text-[13px] font-semibold">{l}
                <Select className="mt-1.5 min-w-[140px] font-normal" value={quick[k]} onChange={(e) => setQuick({ ...quick, [k]: Number(e.target.value) })}>
                  {[...new Set([0, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, quick[k]])].sort((a, b) => a - b).map((h) => <option key={h} value={h}>{h === 0 ? 'Day off' : `${h} ${h === 1 ? 'hour' : 'hours'} a day`}</option>)}
                </Select>
              </label>
            ))}
            <Button variant="soft" disabled={!subjects.length} onClick={() => reshare(draft, [...Array(5).fill(quick.week), quick.end, quick.end])}><Wand2 size={16} aria-hidden="true" /> Share it out</Button>
          </div>

          <div className="mt-5" role="group" aria-label="Hours for each subject and weekday">
            <div className="grid grid-cols-7 gap-1.5 text-center text-[12px] font-semibold text-muted sm:grid-cols-[150px_repeat(7,minmax(0,1fr))]" aria-hidden="true">
              <span className="max-sm:hidden" />{DAYS.map((d) => <span key={d}>{d}</span>)}
            </div>
            {subjects.map((s) => (
              <div key={s.id} className="mt-2.5 grid grid-cols-7 items-center gap-1.5 sm:grid-cols-[150px_repeat(7,minmax(0,1fr))]">
                <span className="flex min-w-0 items-center gap-2 text-[13.5px] font-semibold max-sm:col-span-7 max-sm:mt-1"><i aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} /><span className="truncate">{s.name}</span></span>
                {DAYS.map((d, i) => <HourCell key={d} label={`${s.name} on ${d}, hours`} value={draft.hours[s.id]?.[i] ?? 0} onChange={(v) => setHour(s.id, i, v)} />)}
              </div>
            ))}
            {subjects.length > 0 && (
              <div className="mt-3 grid grid-cols-7 gap-1.5 border-t border-line pt-3 text-center text-[13px] font-bold tabular-nums sm:grid-cols-[150px_repeat(7,minmax(0,1fr))]">
                <span className="text-left text-muted max-sm:col-span-7">Hours a day</span>{totals.map((t, i) => <span key={DAYS[i]} className={cn(!t && 'text-subtle', t > 12 && 'text-warn')}>{t}</span>)}
              </div>
            )}
            {!subjects.length && <p className="m-0 py-4 text-center text-[13.5px] text-muted">Pick at least one subject above.</p>}
          </div>
        </Card>

        <Card aria-labelledby="pl-goal">
          <h2 id="pl-goal" className="m-0 text-[19px]">Is there a date to be ready by?</h2>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Input type="date" aria-label="Ready by (optional)" className="w-auto" min={addDays(today(), 1)} value={draft.goal} onChange={(e) => setDraft({ ...draft, goal: e.target.value })} />
            {draft.goal ? <button type="button" onClick={() => setDraft({ ...draft, goal: '' })} className="inline-flex cursor-pointer items-center gap-1 text-[13px] text-muted hover:text-fg"><X size={14} aria-hidden="true" />No date</button> : <span className="text-[13.5px] text-muted">Optional. For example, your first campus drive.</span>}
          </div>
          {draft.goal && result.finish && !late && <p className="mt-3 mb-0 flex items-center gap-2 text-[14px] text-success"><Check size={16} aria-hidden="true" /> You finish {daysBetween(result.finish, draft.goal) === 0 ? 'on that day' : `${dayCount(daysBetween(result.finish, draft.goal))} early`}.</p>}
          {draft.goal && late && (
            <Banner tone="warn" className="mt-4">
              <span>With these hours you finish {dayCount(daysBetween(draft.goal, result.finish))} late. {need ? `About ${need} hours every day would do it.` : 'Even 12 hours a day is not enough, so drop a subject or move the date.'}</span>
              {need && <Button size="sm" variant="soft" className="mt-2.5" onClick={() => { setQuick({ week: need, end: need }); reshare(draft, Array(7).fill(need)); }}>Use {need} hours a day</Button>}
            </Banner>
          )}
        </Card>
      </div>

      <aside className="lg:sticky lg:top-[94px]" aria-label="Your plan so far">
        <Card variant="feature">
          <div aria-live="polite">
            {result.finish ? (
              <>
                <span className="text-[13px] text-muted">You will be done in</span>
                <p className="m-0 font-display text-[40px] leading-tight font-bold tracking-tight tabular-nums">{dayCount(result.days.length)}</p>
                <p className="m-0 text-[14px] text-muted">on <b className="text-fg">{longDate(result.finish)}</b></p>
              </>
            ) : <p className="m-0 font-semibold">{!subjects.length ? 'Pick a subject to begin.' : result.minutes === 0 ? 'Everything here is already done.' : 'Add hours to see your finish date.'}</p>}
            {result.stuck.length > 0 && <p className="mt-3 mb-0 flex gap-2 text-[13px] text-warn"><AlertTriangle size={15} aria-hidden="true" className="mt-0.5 shrink-0" />No hours yet for {result.stuck.map((id) => subjects.find((s) => s.id === id)?.name).join(', ')}.</p>}
          </div>
          <dl className="mt-4 mb-5 grid grid-cols-[1fr_auto] gap-y-1.5 border-t border-line pt-4 text-[13.5px]">
            {subjects.map((s) => <div key={s.id} className="contents"><dt className="flex items-center gap-2 text-muted"><i aria-hidden="true" className="size-2 rounded-full" style={{ background: s.color }} />{s.name}</dt><dd className="m-0 font-semibold tabular-nums">{Math.round(result.bySubject[s.id].minutes / 60)}h</dd></div>)}
            <dt className="mt-1.5 border-t border-line pt-2 text-muted">Each week</dt><dd className="m-0 mt-1.5 border-t border-line pt-2 font-semibold tabular-nums">{sum(totals)}h</dd>
          </dl>
          <Button block disabled={!result.finish} onClick={onSave}>Save my plan</Button>
          {onCancel && <Button block variant="ghost" className="mt-2" onClick={onCancel}>Cancel</Button>}
          <p className="mt-3 mb-0 text-[12px] text-subtle">Times are estimates: 25, 40 or 60 minutes for an easy, medium or hard question.</p>
        </Card>
      </aside>
    </div>
  );
}

/* ---------------- the saved plan ---------------- */

function TaskRow({ t, subject, done, toggle, bank }) {
  const ticked = done.has(t.item.key);
  const problem = t.item.slug ? bank.get(t.item.slug) : null;
  const to = t.item.to ?? (problem ? `/problems/${problem.id}` : null);
  return (
    <li className="flex items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-fill">
      <button type="button" aria-pressed={ticked} aria-label={`${ticked ? 'Mark not done' : 'Mark done'}: ${t.item.title}`} onClick={() => toggle(t.item.key)} className={cn('grid size-[22px] shrink-0 cursor-pointer place-items-center rounded-[7px] border-2 transition', ticked ? 'border-transparent bg-grad text-on-accent' : 'border-line-strong hover:border-accent')}>
        {ticked && <Check size={14} strokeWidth={3} aria-hidden="true" />}
      </button>
      <span className="min-w-0 grow text-[14px]">
        <span className={cn(ticked && 'text-muted line-through decoration-subtle')}>{t.item.title}</span>{t.resumed && <span className="text-muted"> · continued</span>}
        <span className="block text-[12px] text-muted"><i aria-hidden="true" className="mr-1.5 inline-block size-2 rounded-full" style={{ background: subject?.color }} />{subject?.name}</span>
      </span>
      <span className="shrink-0 text-[12.5px] text-muted tabular-nums">{hm(t.minutes)}</span>
      {to && <Link to={to} aria-label={`Open ${t.item.title}`} className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold no-underline">Open <ArrowRight size={13} aria-hidden="true" /></Link>}
    </li>
  );
}

function DayCard({ day, isToday, byId, done, toggle, bank }) {
  const [open, setOpen] = useState(isToday);
  const hit = day.tasks.filter((t) => done.has(t.item.key)).length;
  const mix = day.tasks.reduce((m, t) => m.set(t.subject, (m.get(t.subject) ?? 0) + t.minutes), new Map());
  if (!day.tasks.length) {
    return <li className="flex items-center gap-3 rounded-lg border border-dashed border-line px-4 py-2.5 text-[13.5px] text-muted"><Coffee size={15} aria-hidden="true" /><b className="font-semibold">{dateLabel(day.date, { weekday: 'short', day: 'numeric', month: 'short' })}</b> Day off</li>;
  }
  return (
    <li className={cn('overflow-hidden rounded-lg border bg-card shadow-card glass', isToday ? 'border-line-strong' : 'border-line')}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left">
        <span className="w-[92px] shrink-0"><b className="block text-[14px]">{isToday ? 'Today' : dateLabel(day.date, { weekday: 'long' })}</b><span className="text-[12px] text-muted">{dateLabel(day.date)}</span></span>
        <span className="flex h-2 min-w-0 grow gap-0.5 overflow-hidden rounded-pill" aria-hidden="true">{[...mix].map(([id, m]) => <i key={id} style={{ flex: m, background: byId.get(id)?.color }} />)}</span>
        <span className="shrink-0 text-right text-[12.5px] text-muted tabular-nums">{hit ? `${hit} of ${day.tasks.length} done` : `${day.tasks.length} ${day.tasks.length === 1 ? 'task' : 'tasks'}`} · {hm(day.minutes)}</span>
        <ChevronDown size={16} aria-hidden="true" className={cn('shrink-0 text-subtle transition-transform duration-200', open && 'rotate-180')} />
      </button>
      {open && <ul className="m-0 list-none border-t border-line p-2">{day.tasks.map((t, i) => <TaskRow key={`${t.item.key}${i}`} t={t} subject={byId.get(t.subject)} done={done} toggle={toggle} bank={bank} />)}</ul>}
    </li>
  );
}

/** One bar per subject across the whole plan. */
function Timeline({ subjects, result, done }) {
  const start = result.days[0].date;
  const span = result.days.length;
  const months = result.days.filter((d, i) => i > 0 && toDate(d.date).getDate() === 1);
  return (
    <Card aria-labelledby="pl-time">
      <h2 id="pl-time" className="m-0 text-[19px]">Timeline</h2>
      <ul className="relative m-0 mt-4 flex list-none flex-col gap-3.5 p-0">
        {subjects.map((s) => {
          const r = result.bySubject[s.id];
          const finished = s.items.filter((i) => done.has(i.key)).length;
          const from = r.first ? daysBetween(start, r.first) / span : 0;
          const to = r.last ? (daysBetween(start, r.last) + 1) / span : 1;
          return (
            <li key={s.id}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]"><b>{s.name}</b><span className="text-muted tabular-nums">{r.left ? `${finished} of ${s.items.length} done · ends ${dateLabel(r.last)}` : 'Done'}</span></div>
              <div className="relative h-3.5 rounded-pill bg-fill"><span className="plan-bar absolute inset-y-0 overflow-hidden rounded-pill" style={{ left: `${from * 100}%`, width: `${(to - from) * 100}%`, background: `color-mix(in srgb, ${s.color} 34%, transparent)` }}><i className="block h-full rounded-pill" style={{ width: `${(finished / s.items.length) * 100}%`, background: s.color }} /></span></div>
            </li>
          );
        })}
      </ul>
      <div className="relative mt-2.5 h-5 text-[11.5px] text-subtle" aria-hidden="true">
        <span className="absolute left-0">{dateLabel(start)}</span>
        {months.map((m) => { const x = daysBetween(start, m.date) / span; return x > 0.14 && x < 0.84 ? <span key={m.date} className="absolute -translate-x-1/2" style={{ left: `${x * 100}%` }}>{dateLabel(m.date, { month: 'short' })}</span> : null; })}
        <span className="absolute right-0">{dateLabel(result.finish)}</span>
      </div>
    </Card>
  );
}

function PlanView({ plan, subjects, result, done, toggle, bank, onEdit }) {
  const [shown, setShown] = useState(7);
  const byId = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const items = subjects.flatMap((s) => s.items);
  const finished = items.filter((i) => done.has(i.key)).length;
  const late = plan.goal && result.finish > plan.goal;
  if (!result.days.length) {
    return <Card className="text-center"><h2 className="m-0 text-2xl">{result.minutes ? 'This plan has no hours yet' : 'You finished your plan'}</h2><p className="text-muted">{result.minutes ? 'Add hours to get your finish date.' : 'Every item is done. Add a subject to keep going.'}</p><Button onClick={onEdit}>Change plan</Button></Card>;
  }
  return (
    <div className="flex flex-col gap-5">
      <Card variant="feature" className="grid items-center gap-5 sm:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
        <div><span className="text-[13px] text-muted">{result.finish ? 'You finish on' : 'Finish date'}</span><p className="m-0 font-display text-[28px] leading-tight font-bold tracking-tight">{result.finish ? longDate(result.finish) : 'Add hours'}</p>{late && <span className="text-[13px] text-warn">{dayCount(daysBetween(plan.goal, result.finish))} after your date</span>}</div>
        <Stat label="Days to go" value={result.days.length} />
        <Stat label="Each week" value={`${sum(totalsOf(Object.fromEntries(subjects.map((s) => [s.id, plan.hours[s.id] ?? []]))))}h`} />
        <div><div className="mb-2 flex justify-between text-[13px]"><span className="text-muted">Done</span><b className="tabular-nums">{finished} of {items.length}</b></div><ProgressBar value={finished / (items.length || 1)} label="Plan progress" /></div>
      </Card>
      {result.stuck.length > 0 && <Banner tone="warn">{result.stuck.map((id) => byId.get(id)?.name).join(', ')} {result.stuck.length > 1 ? 'have' : 'has'} no hours. Change the plan to include {result.stuck.length > 1 ? 'them' : 'it'}.</Banner>}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-labelledby="pl-days">
          <h2 id="pl-days" className="m-0 mb-1 text-xl">Day by day</h2>
          <p className="mt-0 mb-3 text-[13.5px] text-muted">Missed a day? Whatever is left moves forward by itself tomorrow.</p>
          <ol className="m-0 flex list-none flex-col gap-2 p-0">{result.days.slice(0, shown).map((d) => <DayCard key={d.date} day={d} isToday={d.date === today()} byId={byId} done={done} toggle={toggle} bank={bank} />)}</ol>
          {shown < result.days.length && <Button variant="ghost" block className="mt-3" onClick={() => setShown((n) => n + 14)}>Show more days ({result.days.length - shown} left)</Button>}
        </section>
        <div className="xl:sticky xl:top-[94px]">{result.finish && <Timeline subjects={subjects} result={result} done={done} />}</div>
      </div>
    </div>
  );
}

/* ---------------- page ---------------- */

export function PlannerPage() {
  const toast = useToast();
  const { done, toggle, bank, ready } = useDone();
  const [plan, setPlan] = useState(studyPlan.get);
  const [draft, setDraft] = useState(null);

  // first visit: a sensible plan to adjust rather than an empty form
  const editing = draft ?? (plan ? null : { ...DEFAULT_PLAN, hours: shareHours(subjectsFor(DEFAULT_PLAN), [2, 2, 2, 2, 2, 4, 4], done) });
  const shown = editing ?? plan;
  const subjects = useMemo(() => subjectsFor(shown), [shown]);
  // a new day starts from what is done by then
  if (ready && plan && plan.morning?.date !== today()) {
    const next = { ...plan, morning: { date: today(), done: [...done] } };
    studyPlan.set(next);
    setPlan(next);
  }
  const from = editing ? done : morningOf(plan, done);
  const result = useMemo(() => buildSchedule(subjects, shown.hours, today(), from), [subjects, shown, from]);

  const save = () => {
    const next = { ...editing, morning: { date: today(), done: [...done] } };
    studyPlan.set(next);
    setPlan(next);
    setDraft(null);
    window.scrollTo({ top: 0 });
    toast('Plan saved');
  };

  return (
    <>
      <PageHeader
        crumbs={[['Study plans', '/prep'], ['Planner']]} title={editing ? 'Plan your preparation' : 'Your study plan'}
        lead={editing ? 'Choose what to cover and the hours you have. You get a finish date and a task list for every day.' : undefined}
        actions={!editing && <Button variant="ghost" onClick={() => setDraft(plan)}><Pencil size={15} aria-hidden="true" /> Change plan</Button>}
      />
      {editing
        ? <Setup draft={editing} setDraft={setDraft} subjects={subjects} done={done} result={result} onSave={save} onCancel={plan ? () => setDraft(null) : null} />
        : <PlanView plan={plan} subjects={subjects} result={result} done={done} toggle={toggle} bank={bank} onEdit={() => setDraft(plan)} />}
    </>
  );
}

/** On the Study plans page: the way in, or today's share of the saved plan. */
export function PlannerCard() {
  const { done, bank } = useDone();
  const [plan] = useState(studyPlan.get);
  const day = useMemo(() => {
    if (!plan) return null;
    const r = buildSchedule(subjectsFor(plan), plan.hours, today(), morningOf(plan, done));
    return { ...r, now: r.days[0] };
  }, [plan, done]);
  const hit = day?.now?.tasks.filter((t) => done.has(t.item.key)).length ?? 0;
  const next = day?.now?.tasks.find((t) => !done.has(t.item.key));
  const nextProblem = next?.item.slug && bank.get(next.item.slug);
  return (
    <Card variant="feature" className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-4" aria-labelledby="pc-t">
      <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-[16px] bg-grad text-on-accent shadow-btn">{day ? <CalendarDays size={26} /> : <CalendarClock size={26} />}</span>
      <div className="min-w-0 flex-[1_1_300px]">
        {day?.now ? (
          <>
            <h2 id="pc-t" className="m-0 text-[20px]">{day.now.tasks.length ? `Today: ${hit} of ${day.now.tasks.length} done` : 'Today is a day off'}</h2>
            <p className="m-0 mt-0.5 text-[14px] text-muted">{next ? <>Next: <b className="text-fg">{next.item.title}</b>{nextProblem ? '' : ` (${hm(next.minutes)})`}. </> : ''}{day.finish && `You finish on ${longDate(day.finish)}.`}</p>
          </>
        ) : (
          <>
            <h2 id="pc-t" className="m-0 text-[20px]">{day ? 'Your study plan' : 'When will you be ready?'}</h2>
            <p className="m-0 mt-0.5 text-[14px] text-muted">{day ? 'Everything in your plan is done.' : 'Set your hours for DSA, aptitude, English and more. Get a finish date and a plan for every day.'}</p>
          </>
        )}
      </div>
      {day?.now?.tasks.length > 0 && <span className="inline-flex items-center gap-1.5 text-[13.5px] text-muted"><Clock size={15} aria-hidden="true" />{hm(day.now.minutes)}</span>}
      <Button to="/prep/planner">{day ? 'Open my plan' : 'Make my plan'} <ArrowRight size={16} aria-hidden="true" /></Button>
    </Card>
  );
}
