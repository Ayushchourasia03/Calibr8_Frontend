import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RewardPips } from './ScoringExplorer';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/*
 * The scoring section. It holds still while you scroll, and the scroll is the input size:
 * three correct solutions race to the right, and each one stops where it hits the time limit.
 * Shapes are schematic (runtime against input size), not measurements.
 */

const LIMIT = 80; // height of the time limit, in % of the chart
const TIERS = [
  { name: 'Tier 1', size: 'Small inputs', from: 0, to: 0.28 },
  { name: 'Tier 2', size: 'Medium inputs', from: 0.28, to: 0.62 },
  { name: 'Tier 3', size: 'Large inputs', from: 0.62, to: 1 },
];
const RUNNERS = [
  { id: 'brute', name: 'Brute force', cost: 'O(n²)', color: 'var(--danger)', end: 0.38, cleared: 1, at: (t) => LIMIT * (t / 0.38) ** 2 },
  { id: 'better', name: 'Better', cost: 'O(n log n)', color: 'var(--warn)', end: 0.76, cleared: 2, at: (t) => LIMIT * (t / 0.76) ** 1.45 },
  { id: 'optimal', name: 'Optimal', cost: 'O(n)', color: 'var(--success)', end: 1, cleared: 3, at: (t) => 38 * t },
];
const PATHS = RUNNERS.map((r) => Array.from({ length: 61 }, (_, i) => {
  const t = (i / 60) * r.end;
  return `${i ? 'L' : 'M'}${(t * 100).toFixed(2)},${(100 - r.at(t)).toFixed(2)}`;
}).join(' '));

const CAPTIONS = [
  ['Small inputs.', 'Every correct idea passes.'],
  ['Medium inputs.', 'Brute force runs out of time.'],
  ['Large inputs.', 'Only the optimal idea keeps going.'],
  ['The further it gets, the more you earn.', 'Solved it with brute force? Come back with a better idea and earn the difference.'],
];

const stageAt = (t) => (t >= 0.985 ? 3 : t >= TIERS[2].from ? 2 : t >= TIERS[1].from ? 1 : 0);
const REDUCED = '(prefers-reduced-motion: reduce)';

export function TierRace() {
  const root = useRef(null);
  const chart = useRef(null);
  const trail = useRef(null);
  const line = useRef(null);
  const dots = useRef([]);
  const [stage, setStage] = useState(0);
  const [out, setOut] = useState(0); // how many runners have hit the limit

  useGSAP(() => {
    let w = 0;
    let h = 0;
    const measure = () => { w = chart.current.clientWidth; h = chart.current.clientHeight; };
    const draw = (t) => {
      trail.current.style.clipPath = `inset(-12px ${(1 - t) * 100}% -12px -12px)`;
      line.current.style.transform = `translateX(${t * w}px)`;
      RUNNERS.forEach((r, i) => {
        const x = Math.min(t, r.end);
        dots.current[i].style.transform = `translate(${x * w}px, ${-(r.at(x) / 100) * h}px)`;
      });
      setStage(stageAt(t));
      setOut(RUNNERS.filter((r) => r.end < 1 && t >= r.end).length);
    };
    const mm = gsap.matchMedia();
    mm.add(REDUCED, () => {
      const still = () => { measure(); draw(1); };
      still();
      window.addEventListener('resize', still);
      return () => window.removeEventListener('resize', still);
    });
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const run = { t: 0 };
      measure();
      draw(0);
      gsap.timeline({
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.35, onRefresh: () => { measure(); draw(run.t); } },
      })
        .to(run, { t: 1, duration: 0.88, ease: 'none', onUpdate: () => draw(run.t) }, 0.03)
        .to({}, { duration: 0.09 }); // hold on the result before the page moves on
    });
  }, { scope: root });

  const done = stage === 3;
  return (
    <section ref={root} id="scoring" aria-labelledby="scoring-t" className="relative -scroll-mt-24 h-[300vh] motion-reduce:h-auto max-md:h-[270vh]">
      <div className="sticky top-0 flex h-svh min-h-[560px] flex-col overflow-hidden bg-bg/90 pt-[92px] pb-6 motion-reduce:relative max-md:pt-20">
        <div className="mx-auto grid w-full max-w-[1280px] gap-x-12 gap-y-3 px-6 max-md:px-5 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <h2 id="scoring-t" className="m-0 text-[clamp(26px,2.8vw,38px)] leading-[1.12] font-semibold tracking-[-0.035em] text-balance">Correct is only the first tier.</h2>
          <p className="sr-only">We run your code against three tiers of tests, each with bigger inputs. Brute force passes tier 1 and runs out of time in tier 2. A better idea runs out of time in tier 3. The optimal idea passes all three. The further your code gets, the more it earns.</p>
          <div aria-hidden="true" className="grid lg:pb-1">
            {CAPTIONS.map(([a, b], i) => (
              <p key={a} className={cn('col-start-1 row-start-1 m-0 self-end text-[16px] leading-snug transition-[opacity,translate] duration-300 ease-out', i === stage ? 'opacity-100' : cn('opacity-0', i < stage ? '-translate-y-2' : 'translate-y-2'))}>
                <b className="font-semibold">{a}</b> <span className="text-muted">{b}</span>
              </p>
            ))}
          </div>
        </div>

        <div aria-hidden="true" className="relative mt-6 min-h-0 flex-1">
          <div ref={chart} className="absolute inset-0 border-b border-line-strong">
            {/* tier zones */}
            {TIERS.map((z, i) => (
              <div key={z.name} className={cn('absolute inset-y-0 transition-colors duration-500', i > 0 && 'border-l border-line', !done && stage === i && 'bg-fill')} style={{ left: `${z.from * 100}%`, width: `${(z.to - z.from) * 100}%` }} />
            ))}
            {/* time limit */}
            <div className="absolute inset-x-0 top-0 border-b-2 border-dashed border-danger bg-danger-bg" style={{ height: `${100 - LIMIT}%` }}>
              <span className="absolute top-2 right-6 text-[14px] font-semibold text-danger max-md:right-3 max-md:text-[12px]">Time limit</span>
            </div>
            <div ref={trail} className="absolute inset-0">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
                {RUNNERS.map((r, i) => <path key={r.id} d={PATHS[i]} fill="none" style={{ stroke: r.color }} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}
              </svg>
            </div>
            <i ref={line} className={cn('absolute inset-y-0 left-0 w-px bg-fg/50 transition-opacity duration-300', done && 'opacity-0')} />
            {RUNNERS.map((r, i) => {
              const stopped = i < out;
              const won = done && r.cleared === 3;
              return (
                <div key={r.id} ref={(el) => { dots.current[i] = el; }} className="absolute bottom-0 left-0 size-0 will-change-transform">
                  <span className={cn('absolute grid size-9 -translate-1/2 place-items-center rounded-full text-white transition-[scale] duration-200 ease-out', stopped ? 'scale-100' : 'scale-[0.55]', won && 'opacity-0')} style={{ background: r.color }}>
                    {stopped && <X size={20} strokeWidth={3} className="text-bg" />}
                  </span>
                  <span className={cn('absolute right-7 bottom-3 text-[15px] font-semibold whitespace-nowrap transition-opacity duration-200 max-md:right-6 max-md:text-[12.5px]', stopped || won ? 'opacity-100' : 'opacity-0')} style={{ color: r.color }}>{won ? 'Every test passed' : 'Out of time'}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div aria-hidden="true" className="relative h-12 border-b border-line">
          {TIERS.map((z, i) => (
            <span key={z.name} className={cn('absolute top-3 flex gap-x-2 pl-4 text-[14px] leading-tight transition-colors duration-300 max-md:top-2 max-md:flex-col max-md:pl-2.5 max-md:text-[12px]', stage >= i ? 'text-fg' : 'text-subtle')} style={{ left: `${z.from * 100}%` }}><b>{z.name}</b><span className="text-muted max-md:text-[11px]">{z.size}</span></span>
          ))}
        </div>

        <ul aria-hidden="true" className="mx-auto mt-6 mb-0 grid w-full max-w-[1280px] list-none grid-cols-3 gap-6 px-6 max-md:gap-3 max-md:px-5">
          {RUNNERS.map((r, i) => {
            const cleared = Math.min(r.cleared, stage);
            const stopped = i < out;
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <span className={cn('transition-opacity duration-300', stopped && 'opacity-55')}>
                  <b className="flex items-center gap-2 text-[15px] max-md:text-[13.5px]"><i className="size-3 shrink-0 rounded-full" style={{ background: r.color }} />{r.name}</b>
                  <span className="font-mono text-[13px] text-muted max-md:text-[11px]">{r.cost}</span>
                </span>
                <span className="flex items-center gap-2"><RewardPips n={cleared} />{done && r.cleared === 3 && <Check size={18} strokeWidth={3} className="text-success max-md:hidden" />}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
