import { useEffect, useRef, useState } from 'react';
import { LEVEL_LABEL } from '@/config';
import { Tag } from '@/components/ui';
import { cn } from '@/lib/utils';
import { useInViewOnce } from './LandingParts';

/* Same day, three students, three different questions. Deals a new set as the days pass. */
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday'];
const STUDENTS = [
  { who: 'Just starting out', level: 'easy', questions: [['Reverse the Words', 'Strings'], ['Missing Number', 'Arrays'], ['Balanced Brackets', 'Stacks'], ['First Unique Letter', 'Hashing']] },
  { who: 'Knows the basics', level: 'medium', questions: [['Longest Calm Window', 'Sliding window'], ['Rotated Search', 'Binary search'], ['Group the Anagrams', 'Hashing'], ['Level by Level', 'Trees']] },
  { who: 'Aiming for product companies', level: 'hard', questions: [['Cheapest Route Home', 'Graphs'], ['Edit Distance', 'Dynamic programming'], ['Merge K Streams', 'Heaps'], ['Skyline', 'Sweep line']] },
];

export function DailyDeal({ paused = false }) {
  const ref = useRef(null);
  const seen = useInViewOnce(ref);
  const [day, setDay] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!seen || !auto || paused || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setTimeout(() => setDay((d) => (d + 1) % DAYS.length), 3400);
    return () => clearTimeout(id);
  }, [seen, auto, paused, day]);
  return (
    <div ref={ref}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Choose a day" className="flex gap-1 rounded-pill border border-line-strong bg-topbar p-1 glass">
          {DAYS.map((d, i) => (
            <button key={d} type="button" aria-pressed={i === day} onClick={() => { setAuto(false); setDay(i); }} className={cn('cursor-pointer rounded-pill px-4 py-1.5 text-[13.5px] font-semibold transition-colors max-sm:px-3', i === day ? 'bg-grad text-on-accent' : 'text-muted hover:text-fg')}>
              {d.slice(0, 3)}<span className="max-sm:hidden">{d.slice(3)}</span>
            </button>
          ))}
        </div>
      </div>
      <ol className="m-0 grid list-none gap-5 p-0 [perspective:1400px] md:grid-cols-3">
        {STUDENTS.map((s, i) => {
          const [title, topic] = s.questions[day];
          return (
            <li key={s.who}>
              <p data-quiet className="mb-3 w-fit text-[14px] font-medium text-muted">{s.who}</p>
              <div key={day} className="deal-card relative flex min-h-[176px] flex-col overflow-hidden rounded-xl border border-line-strong bg-card-solid p-5 shadow-pop" style={{ '--i': i }}>
                <div className="flex items-center justify-between"><Tag tone={s.level}>{LEVEL_LABEL[s.level]}</Tag><span className="text-[13px] text-muted">{topic}</span></div>
                <b className="mt-auto text-[20px] leading-tight tracking-[-0.02em]">{title}</b>
                <div className="mt-4 text-[13.5px] text-muted">
                  <span className="flex justify-between">Chance of solving it<b className="text-fg tabular-nums">about 70%</b></span>
                  <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded-pill bg-fill-2"><i className="deal-fill block h-full w-[70%] origin-left rounded-pill bg-success" /></span>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
