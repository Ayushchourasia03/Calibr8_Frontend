import { useRef } from 'react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useInViewOnce } from './LandingParts';

/*
 * The scoring section. Three correct ideas run through three sizes of input, once, when the section comes into view.
 * It scrolls like the rest of the page. Movement is in styles/hero.css. Lanes are schematic, not measurements.
 */
const SIZES = ['Small inputs', 'Medium inputs', 'Large inputs'];
const IDEAS = [
  { name: 'Brute force', cost: 'O(n²)', fill: [1, 0.35, 0], color: 'linear-gradient(90deg,#ff3b7f,#ff7a59)', end: 'Too slow on medium inputs' },
  { name: 'Better', cost: 'O(n log n)', fill: [1, 1, 0.45], color: 'linear-gradient(90deg,#ff981f,#ffc53d)', end: 'Too slow on large inputs' },
  { name: 'Optimal', cost: 'O(n)', fill: [1, 1, 1], color: 'linear-gradient(90deg,#12c4bd,#2b8cff)', end: 'Passes every test' },
];

export function TierRace() {
  const ref = useRef(null);
  const on = useInViewOnce(ref, '0px 0px -15% 0px');
  return (
    <section id="scoring" aria-labelledby="scoring-t" className="mx-auto grid w-full max-w-[1280px] -scroll-mt-8 items-center gap-x-14 gap-y-7 px-6 py-16 max-md:px-5 max-md:py-12 lg:grid-cols-[0.72fr_1fr]">
      <div>
        <h2 id="scoring-t" className="mb-3 text-[clamp(26px,2.8vw,38px)] leading-[1.12] font-semibold tracking-[-0.035em] text-balance">Correct is only the first tier.</h2>
        <p className="m-0 max-w-[460px] text-[16px] leading-relaxed text-muted">We run your code on small, medium and large inputs. The further it gets, the more you earn.</p>
        <p className="mt-3 mb-0 max-w-[460px] text-[16px] leading-relaxed text-muted">Solved it with brute force? Come back with a better idea and earn the difference.</p>
      </div>
      <div ref={ref} data-theme="dark" data-on={on || undefined} className="lanes rounded-xl bg-[#0d0e12] px-7 pt-5 pb-3 text-fg shadow-pop max-sm:px-4 dark:border dark:border-line-strong">
        <div aria-hidden="true" className="grid grid-cols-3 gap-1.5 border-b border-line pb-3 text-[13px] text-muted sm:ml-[126px]">
          {SIZES.map((s) => <span key={s}>{s.split(' ')[0]}<span className="max-sm:hidden"> inputs</span></span>)}
        </div>
        <ul className="m-0 list-none p-0">
          {IDEAS.map((idea, i) => {
            const passed = i === 2;
            return (
              <li key={idea.name} className="grid items-center gap-x-4 gap-y-2 border-b border-line py-4 last:border-b-0 sm:grid-cols-[110px_minmax(0,1fr)]" style={{ '--i': i }}>
                <span className="leading-tight max-sm:flex max-sm:items-baseline max-sm:gap-2"><b className="block text-[15px] font-semibold">{idea.name}</b><span className="font-mono text-[12.5px] text-muted">{idea.cost}</span></span>
                <span>
                  <span aria-hidden="true" className="grid grid-cols-3 gap-1.5">
                    {idea.fill.map((f, t) => <span key={t} className="h-3.5 rounded-pill bg-fill-2">{f > 0 && <i className="lane-fill block h-full origin-left rounded-pill" style={{ '--t': t, width: `${f * 100}%`, background: idea.color }} />}</span>)}
                  </span>
                  <span className={cn('lane-end mt-2 flex items-center gap-1.5 text-[13.5px] font-medium', passed ? 'text-[#5eead4]' : 'text-muted')}>{passed ? <Check size={15} strokeWidth={2.5} aria-hidden="true" /> : <X size={15} strokeWidth={2.5} aria-hidden="true" />}{idea.end}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
