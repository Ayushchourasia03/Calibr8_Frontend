import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/*
 * The Calibr8 dial, opened like a fan of coloured glass. Cool, short blades are easy questions; hot, long ones are hard.
 * It opens once, then the blade that suits a student slides out and the card at the hub names the question.
 * Pointing at a blade picks it. Kept to one corner of the page. Movement is in styles/landing.css.
 * Decorative: the words beside it say the same.
 */
const LEVELS = [
  ['Easy', [['Reverse the Words', 'Strings'], ['Missing Number', 'Arrays'], ['Balanced Brackets', 'Stacks'], ['First Unique Letter', 'Hashing'], ['Two Halves Meet', 'Linked list']]],
  ['Medium', [['Group the Anagrams', 'Hashing'], ['Rotated Search', 'Binary search'], ['Longest Calm Window', 'Sliding window'], ['Level by Level', 'Trees'], ['Second Highest Pay', 'SQL']]],
  ['Hard', [['Widest Branch', 'Trees'], ['Edit Distance', 'Dynamic programming'], ['Cheapest Route Home', 'Graphs'], ['Merge K Streams', 'Heaps'], ['Skyline', 'Sweep line']]],
];
const COUNT = 27;
const SPREAD = 156; // degrees from the first blade to the last
const STEP = SPREAD / (COUNT - 1);

/** A colour along the cool-to-hot range, 0 to 1. */
const shade = (t) => {
  const s = Math.min(3, Math.floor(t * 4));
  return `color-mix(in oklch, var(--k${s + 1}) ${Math.round((t * 4 - s) * 100)}%, var(--k${s}))`;
};
const BLADES = Array.from({ length: COUNT }, (_, i) => {
  const q = Math.floor((i / COUNT) * 15); // 15 questions, easiest first
  const [level, list] = LEVELS[Math.floor(q / 5)];
  const [title, topic] = list[q % 5];
  return { level, title, topic, angle: -SPREAD / 2 + i * STEP, color: shade(i / (COUNT - 1)), length: Math.round(262 + i * 5.2) };
});
const PICKS = [[13, 'Meera'], [4, 'Aditi'], [22, 'Rohan']];
const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** The blades alone. `at` is the blade that slides out. */
export function Blades({ play, at = -1, className }) {
  return (
    <div aria-hidden="true" data-play={play || undefined} className={cn('blades', className)}>
      {BLADES.map((b, i) => (
        <span key={b.angle} className="blade" data-on={i === at || undefined} style={{ '--i': i, '--a': `${b.angle.toFixed(1)}deg`, '--c': b.color, height: b.length }}><i /></span>
      ))}
    </div>
  );
}

export function ColorDial({ play, paused, className }) {
  const [pick, setPick] = useState(-1); // -1 until the fan has opened
  const [hover, setHover] = useState(null);
  const box = useRef(null);
  useEffect(() => {
    if (!play) return undefined;
    const id = setTimeout(() => setPick(0), still() ? 0 : 1350);
    return () => clearTimeout(id);
  }, [play]);
  useEffect(() => {
    if (pick < 0 || paused || hover !== null || still()) return undefined;
    const id = setTimeout(() => setPick((p) => (p + 1) % PICKS.length), 5200);
    return () => clearTimeout(id);
  }, [pick, paused, hover]);

  const point = (e) => {
    if (e.pointerType !== 'mouse' || pick < 0) return;
    const r = box.current.getBoundingClientRect();
    const k = r.width / box.current.offsetWidth; // the dial is scaled on smaller screens
    const dx = (e.clientX - r.left - r.width / 2) / k;
    const dy = (r.bottom - e.clientY) / k + 34; // the hub sits just below the picture
    const far = Math.hypot(dx, dy);
    const i = Math.round(((Math.atan2(dx, dy) * 180) / Math.PI + SPREAD / 2) / STEP);
    setHover(far < 130 || far > 430 || i < 0 || i >= COUNT ? null : i);
  };
  const at = hover ?? PICKS[pick]?.[0] ?? -1;
  const blade = BLADES[at];
  return (
    <div ref={box} aria-hidden="true" onPointerMove={point} onPointerLeave={() => setHover(null)} className={cn('dial', className)}>
      <Blades play={play} at={at} />
      <div className="dial-card" data-show={Boolean(blade) || undefined}>
        {blade && (
          <div key={at} className="dial-swap">
            <span className="flex items-center justify-between gap-3 text-[12.5px] text-muted">{hover === null ? `Picked for ${PICKS[pick][1]}` : 'At this level'}<span className="inline-flex items-center gap-1.5 font-semibold text-fg"><i className="size-2.5 rounded-full" style={{ background: blade.color }} />{blade.level}</span></span>
            <b className="mt-1 block truncate text-[17px] leading-snug font-semibold tracking-[-0.02em]">{blade.title}</b>
            <span className="block truncate text-[13px] text-muted">{blade.topic}</span>
            <span className="mt-2.5 block h-1.5 overflow-hidden rounded-pill bg-fill-2"><i className="block h-full w-[70%] rounded-pill" style={{ background: blade.color }} /></span>
            <span className="mt-1.5 block text-[12.5px] text-muted"><b className="text-fg">70%</b> chance of solving it</span>
          </div>
        )}
      </div>
    </div>
  );
}
