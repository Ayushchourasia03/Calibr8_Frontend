import { useEffect, useRef, useState } from 'react';
import { Check, Flame, Gauge, GitBranch, Layers3, ShieldCheck, Trophy, X } from 'lucide-react';
import { LEVEL_LABEL } from '@/config';
import { Tag } from '@/components/ui';
import { COMPANIES, CompanyTile } from '@/features/tracks';
import { cn } from '@/lib/utils';
import { Dial } from './Dial';
import { JudgeDemo } from './JudgeDemo';

/*
 * The first screen: one window that plays through everything Calibr8 does.
 * The bar under the active item is the timer, so hovering (which pauses the CSS animation)
 * pauses the tour. Any click inside hands control to the visitor for good.
 */

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Counts 0..n-1 on a loop while `auto` is on. */
function useLoop(n, ms, auto) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!auto || reduced()) return undefined;
    const id = setTimeout(() => setI((x) => (x + 1) % n), ms);
    return () => clearTimeout(id);
  }, [auto, i, n, ms]);
  return [i, setI];
}

/* ---------- 1. Daily question ---------- */
const OTHERS = [['Aditi', 'Reverse the Words', 'easy'], ['Rohan', 'Cheapest Route Home', 'hard'], ['Meera', 'Group the Anagrams', 'medium']];

function DailyPane() {
  return (
    <div className="grid h-full content-center gap-x-10 gap-y-6 sm:grid-cols-[210px_minmax(0,1fr)]">
      <div className="text-center max-sm:mx-auto max-sm:w-[180px]">
        <Dial />
        <b className="mt-3 block text-[22px] leading-none tracking-[-0.03em]">70%</b>
        <span className="text-[13px] text-muted">chance you solve it</span>
      </div>
      <div className="min-w-0">
        <div className="pt-in rounded-lg border border-line-strong bg-card-2 p-4">
          <div className="flex items-center justify-between text-[13px] text-muted">Your question today<Tag tone="medium">{LEVEL_LABEL.medium}</Tag></div>
          <b className="mt-2 block text-[19px] tracking-[-0.02em]">Longest Calm Window</b>
          <span className="text-[13.5px] text-muted">Sliding window, about 25 minutes</span>
        </div>
        <p className="mt-5 mb-1 text-[13px] text-muted">Other students got something else</p>
        <ul className="m-0 list-none p-0">
          {OTHERS.map(([who, q, level], i) => (
            <li key={who} className="pt-in flex items-center gap-3 border-b border-line py-2 text-[14px] last:border-b-0" style={{ '--i': i + 3 }}><span className="w-12 shrink-0 text-muted">{who}</span><span className="min-w-0 truncate font-medium">{q}</span><span className="ml-auto text-[13px] font-semibold" style={{ color: `var(--${level})` }}>{LEVEL_LABEL[level]}</span></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ---------- 3. Relaxed or strict ---------- */
const RULES = [
  ['Hints and code visualizer', true, false],
  ['Paste from outside', true, false],
  ['Leave the tab freely', true, false],
  ['Verified mark on your profile', false, true],
];

function ModesPane({ auto }) {
  const [m, setM] = useLoop(2, 2700, auto);
  const strict = m === 1;
  return (
    <div className="mx-auto grid h-full max-w-[560px] content-center">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Choose a mode" className="relative grid w-[230px] grid-cols-2 rounded-pill border border-line-strong p-1">
          <span aria-hidden="true" className={cn('absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-pill transition-[translate,background-color] duration-300 ease-out', strict ? 'translate-x-full bg-[#e5384f]' : 'bg-sky-600')} />
          {['Relaxed', 'Strict'].map((t, i) => <button key={t} type="button" aria-pressed={m === i} onClick={() => setM(i)} className={cn('relative min-h-9 cursor-pointer rounded-pill text-[14px] font-semibold transition-colors', m === i ? 'text-white' : 'text-muted hover:text-fg')}>{t}</button>)}
        </div>
        <span className="flex items-baseline gap-2 text-[14px] text-muted"><b key={m} className="pt-pop text-[34px] leading-none tracking-[-0.04em] text-fg tabular-nums">{strict ? '1.5×' : '1×'}</b>points</span>
      </div>
      <ul className="mt-5 mb-0 list-none border-t border-line p-0">
        {RULES.map(([label, r, s], i) => {
          const on = strict ? s : r;
          return (
            <li key={label} className="flex items-center justify-between border-b border-line py-3 text-[15px]">
              <span className={cn('transition-colors duration-300', !on && 'text-muted')}>{label}</span>
              <span className={cn('grid size-6 place-items-center rounded-full transition-colors duration-300', on ? 'bg-success-bg text-success' : 'bg-danger-bg text-danger')} style={{ transitionDelay: `${i * 60}ms` }}>{on ? <Check size={14} strokeWidth={3} aria-label="Yes" /> : <X size={14} strokeWidth={3} aria-label="No" />}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 mb-0 min-h-[44px] text-[14px] text-muted">{strict ? 'Fullscreen, no help. A clean solve is proof you can do it alone.' : 'Take a hint, watch your code run, and learn at your own pace.'}</p>
    </div>
  );
}

/* ---------- 4. Placement rounds ---------- */
const PICKS = ['tcs', 'amazon', 'infosys', 'google', 'accenture', 'microsoft', 'deloitte', 'adobe', 'zoho'].map((s) => COMPANIES.find((c) => c.slug === s)).filter(Boolean);

function RoundsPane({ auto }) {
  const [k, setK] = useLoop(PICKS.length, 2100, auto);
  const c = PICKS[k];
  return (
    <div className="grid h-full content-center gap-x-10 gap-y-5 sm:grid-cols-[210px_minmax(0,1fr)]">
      <div>
        <div role="group" aria-label="Choose a company" className="grid grid-cols-3 gap-2.5 max-sm:flex max-sm:flex-wrap">
          {PICKS.map((x, i) => (
            <button key={x.slug} type="button" aria-label={x.name} aria-pressed={i === k} onClick={() => setK(i)} className={cn('grid aspect-square cursor-pointer place-items-center rounded-md border transition-[border-color,background-color,opacity] duration-200 max-sm:size-11', i === k ? 'border-fg bg-fill-2' : 'border-line opacity-60 hover:opacity-100')}><CompanyTile c={x} size={34} /></button>
          ))}
        </div>
        <p className="mt-3 mb-0 text-[13px] text-muted max-sm:hidden">And {COMPANIES.length - PICKS.length} more</p>
      </div>
      <div className="min-w-0 sm:min-h-[290px]">
        <b className="block text-[19px] tracking-[-0.02em]">How {c.name} hires</b>
        <ol key={c.slug} className="mt-3 mb-0 list-none p-0">
          {c.steps.slice(0, 5).map((s, i) => (
            <li key={s.id} className="pt-in flex items-center gap-3 border-b border-line py-2.5 last:border-b-0" style={{ '--i': i }}>
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-fill-2 text-[12px] font-bold">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-[14.5px] font-medium">{s.name}</span>
              <span className="shrink-0 text-[13px] text-muted max-md:hidden">{s.duration.split(' · ').at(-1)}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ---------- 5. Ranks ---------- */
const TIERS = ['Seed', 'Sprout', 'Spark', 'Flame', 'Nova', 'Pulsar', 'Zenith'];

function RankPane() {
  return (
    <div className="grid h-full content-center">
      <ol aria-label="Ranks, lowest to highest" className="m-0 grid h-[210px] list-none grid-cols-7 items-end gap-2 p-0">
        {TIERS.map((t, i) => {
          const reached = i <= 2;
          return (
            <li key={t} className={cn(`tier-gem-${t.toLowerCase()} pt-in flex flex-col items-center`, !reached && 'opacity-45')} style={{ '--i': i }}>
              <span aria-hidden="true" className={cn('mb-2.5 size-6 rotate-45 rounded-[7px] bg-[image:var(--tier-c)] max-sm:size-4 max-sm:rounded-[5px]', i === 2 && 'ring-2 ring-fg ring-offset-4 ring-offset-card-solid')} />
              <b className="mb-1.5 text-[13px] max-sm:text-[10.5px]">{t}</b>
              <span aria-hidden="true" className={cn('w-full rounded-t-sm', reached ? 'bg-[image:var(--tier-c)]' : 'bg-fill-2')} style={{ height: 24 + i * 18 }} />
            </li>
          );
        })}
      </ol>
      <div className="grid gap-x-8 gap-y-3 border-t border-line-strong pt-5 text-[14px] text-muted sm:grid-cols-3">
        <span className="flex items-center gap-2.5"><Trophy size={18} className="shrink-0 text-fg" aria-hidden="true" /><span><b className="text-fg">Spark 2</b> after 3 months</span></span>
        <span className="flex items-center gap-2.5"><Flame size={18} className="shrink-0 text-[#ff8a3d]" aria-hidden="true" /><span><b className="text-fg">12-day</b> streak</span></span>
        <span className="flex items-center gap-2.5"><ShieldCheck size={18} className="shrink-0 text-success" aria-hidden="true" /><span><b className="text-fg">18</b> verified solves</span></span>
      </div>
      <p className="mt-4 mb-0 text-[13px] text-muted">Example student. Coins and money never move a rank.</p>
    </div>
  );
}

const STOPS = [
  { id: 'daily', Icon: Gauge, name: 'A question picked for you', text: 'Matched to your level, every day', secs: 6, Pane: DailyPane },
  { id: 'judge', Icon: Layers3, name: 'Code tested in three tiers', text: 'See if your idea is fast enough', secs: 12.6, Pane: JudgeDemo },
  { id: 'modes', Icon: ShieldCheck, name: 'Relaxed or strict', text: 'Learn with hints, prove it for 1.5×', secs: 8, Pane: ModesPane },
  { id: 'rounds', Icon: GitBranch, name: 'Every placement round', text: `How ${COMPANIES.length} companies hire`, secs: 8.4, Pane: RoundsPane },
  { id: 'ranks', Icon: Trophy, name: 'A rank you earn', text: 'Moved only by solving', secs: 6, Pane: RankPane },
];

export function ProductTour({ play = true }) {
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  const list = useRef(null);
  const { id, Pane, name } = STOPS[at];
  useEffect(() => {
    // On phones the list is a row that scrolls sideways: keep the active item in view without moving the page
    const box = list.current;
    const el = box?.children[at + 1]; // the first child is the sliding marker
    if (el && box.scrollWidth > box.clientWidth) box.scrollTo?.({ left: el.offsetLeft - 20, behavior: 'smooth' });
  }, [at]);
  return (
    <div onClickCapture={() => setAuto(false)} data-manual={!auto || undefined} className="tour grid overflow-hidden rounded-xl border border-line-strong bg-card-solid shadow-pop lg:grid-cols-[290px_minmax(0,1fr)]">
      <ul ref={list} aria-label="What Calibr8 does" className="relative m-0 flex list-none flex-col border-line bg-card-2 p-2 max-lg:[scrollbar-width:none] max-lg:flex-row max-lg:overflow-x-auto max-lg:border-b lg:border-r">
        <li aria-hidden="true" className="absolute inset-x-2 top-2 rounded-md bg-card-solid transition-transform duration-300 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none max-lg:hidden" style={{ height: `calc((100% - 16px) / ${STOPS.length})`, transform: `translateY(${at * 100}%)` }} />
        {STOPS.map((s, i) => {
          const on = i === at;
          return (
            <li key={s.id} className="shrink-0 lg:flex-1">
              <button type="button" aria-pressed={on} onClick={() => setAt(i)} className={cn('relative flex size-full cursor-pointer items-center gap-3 overflow-hidden rounded-md px-3.5 py-3 text-left transition-colors duration-200', on ? 'text-fg max-lg:bg-card-solid' : 'text-muted hover:text-fg')}>
                <s.Icon size={19} className="shrink-0" aria-hidden="true" />
                <span className="min-w-0"><b className="block text-[14.5px] leading-snug font-semibold whitespace-nowrap">{s.name}</b><span className="block text-[13px] leading-snug text-muted max-lg:hidden">{s.text}</span></span>
                {on && auto && play && <i key={at} aria-hidden="true" className="tour-timer absolute inset-x-0 bottom-0 h-0.5 origin-left bg-fg" style={{ animationDuration: `${s.secs}s` }} onAnimationEnd={() => setAt((x) => (x + 1) % STOPS.length)} />}
              </button>
            </li>
          );
        })}
      </ul>
      <section aria-label={name} className="h-[408px] min-w-0 overflow-hidden max-sm:h-[530px]">
        <div key={id} className={cn('tour-pane h-full', id !== 'judge' && 'px-8 py-5 max-sm:px-5')}><Pane auto={auto && play} /></div>
      </section>
    </div>
  );
}
