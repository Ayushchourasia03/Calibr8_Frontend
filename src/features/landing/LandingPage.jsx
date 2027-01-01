import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ArrowRight, Check, CircleHelp, Clock, Copy, Eye, Flame, Lightbulb, Maximize, Minus, NotebookPen, Pause, Play, ShieldCheck, Sparkles, Waypoints, X } from 'lucide-react';
import { Button, Icon } from '@/components/ui';
import { cn } from '@/lib/utils';
import { ConceptVideo } from './ConceptVideo';
import { DailyDeal } from './DailyDeal';
import { IntroReveal, IntroSplash, useIntroDone } from './IntroSplash';
import { PainMarquee, RankStairs, useInViewOnce } from './LandingParts';
import { CalibrationField } from './CalibrationField';
import { Dial } from './Dial';
import { ProductTour } from './ProductTour';
import { CompanyWall, PlacementRounds } from './PlacementRounds';
import { TierRace } from './TierRace';

/*
 * Landing page. The intro plays first (once per tab), then the hero demo starts.
 * One big scroll moment (TierRace), one quiet one (the rounds rail), and small loops where they
 * explain something. Sections do not fade in: content is simply there. Reduced motion is respected.
 */

const WRAP = 'mx-auto w-full max-w-[1280px] px-6 max-md:px-5';
const H2 = 'mb-3 text-[clamp(26px,2.8vw,38px)] leading-[1.12] font-semibold tracking-[-0.035em] text-balance';

const TICKER = [['Grid3x3', 'Arrays'], ['Type', 'Strings'], ['Hash', 'Hashing'], ['Layers', 'Sliding window'], ['RefreshCw', 'Recursion'], ['Table2', 'Dynamic programming'], ['Network', 'Trees'], ['Share2', 'Graphs'], ['Database', 'SQL'], ['Puzzle', 'Aptitude'], ['Box', 'OOPs'], ['Cpu', 'Operating systems'], ['Globe', 'Networks'], ['BookOpen', 'Verbal']];

function Section({ id, title, lead, children, className }) {
  return (
    <section id={id} aria-labelledby={id && `${id}-t`} className={cn(WRAP, '-scroll-mt-8 py-16 max-md:py-12', className)}>
      {title && (
        <header data-quiet className="mb-8 w-fit max-w-[680px]">
          <h2 id={id && `${id}-t`} className={H2}>{title}</h2>
          {lead && <p className="m-0 max-w-[600px] text-[16px] leading-relaxed text-muted">{lead}</p>}
        </header>
      )}
      {children}
    </section>
  );
}

function Hero({ paused }) {
  const ready = useIntroDone();
  return (
    <section aria-labelledby="hero-t" className={cn(WRAP, 'pt-12 pb-10 max-md:pt-8')}>
      <IntroReveal className="mb-8 grid items-center gap-x-14 gap-y-5 lg:grid-cols-[1.05fr_1fr] max-md:mb-7">
        <h1 id="hero-t" data-quiet className="m-0 w-fit text-[clamp(31px,3.7vw,50px)] leading-[1.06] font-semibold tracking-[-0.042em] text-balance">Get better quietly, one question a day.</h1>
        <div data-quiet>
          <p className="mt-0 mb-4 max-w-[560px] text-[16px] leading-relaxed text-pretty text-muted">Calibr8 gets students ready for campus placements. It picks a question at your level each day, checks how fast your code really is, and prepares you for every other round too.</p>
          <div className="flex flex-wrap gap-2.5">
            <Button to="/auth?mode=signup" className="group active:scale-[0.97]">Start free <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" /></Button>
            <Button variant="ghost" to="/problems" className="active:scale-[0.97]">Browse problems</Button>
          </div>
        </div>
      </IntroReveal>
      <IntroReveal delay={420}><ProductTour play={ready && !paused} /></IntroReveal>
    </section>
  );
}

/** The page ends where the intro began: the dial comes to rest, and the first question is waiting. */
function Closing() {
  const ref = useRef(null);
  const on = useInViewOnce(ref, '0px 0px -20% 0px');
  return (
    <section ref={ref} aria-labelledby="start-t" className={cn(WRAP, 'pt-8 text-center')}>
      <div data-quiet className="mx-auto w-fit">
        <Dial on={on} className="mx-auto mb-6 block w-[200px]" />
        <h2 id="start-t" className="m-0 text-[clamp(28px,3.4vw,44px)] leading-[1.1] font-semibold tracking-[-0.04em] text-balance">Your first question is ready.</h2>
        <p className="mx-auto mt-3 mb-6 max-w-[440px] text-[16px] leading-relaxed text-balance text-muted">Pick a topic and a level. We find the question that is just hard enough.</p>
        <Link to="/auth?mode=signup" className="group inline-flex h-12 items-center gap-2 rounded-pill bg-grad px-7 text-[16px] font-semibold text-on-accent no-underline shadow-btn transition-[scale,filter] duration-150 ease-out hover:brightness-110 active:scale-[0.97]">Start free <ArrowRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1" /></Link>
      </div>
    </section>
  );
}

export function LandingPage() {
  const [paused, setPaused] = useState(false);
  const { hash, key } = useLocation();
  useEffect(() => {
    // `key` changes on every navigation, so clicking the same nav link twice still scrolls
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash, key]);

  return (
    <div data-paused={paused || undefined} className="no-glass landing relative isolate overflow-x-clip">
      <IntroSplash />
      <CalibrationField paused={paused} />
      <Hero paused={paused} />

      <div id="how">
        <div data-quiet className="flex items-center border-y border-line bg-bg/70 pr-6 max-md:pr-3">
        <div aria-hidden="true" className="ticker-wrap min-w-0 flex-1 overflow-hidden py-3 text-[14px] [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          <div className="flex w-max animate-ticker font-semibold text-muted">
            {[...TICKER, ...TICKER].map(([i, t], k) => <span key={k} className="inline-flex items-center gap-2.5 pr-11 whitespace-nowrap"><Icon name={i} size={16} />{t}</span>)}
          </div>
        </div>
          <button type="button" onClick={() => setPaused((p) => !p)} className="ml-3 inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-pill px-3.5 text-[13px] font-medium text-muted transition-colors hover:bg-fill-2 hover:text-fg motion-reduce:hidden">
            {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}{paused ? 'Play' : 'Pause'}<span className="-ml-1 max-sm:sr-only"> motion</span>
          </button>
        </div>
        <Section id="how-it-works" title="No two students get the same question." lead="Pick a topic and a level. Each day we choose a question you have about a 70% chance of solving: hard enough to teach you something, easy enough to finish.">
          <DailyDeal paused={paused} />
        </Section>
      </div>

      <TierRace />

      <Section id="modes" title="Learn in relaxed. Prove it in strict." lead="You pick the mode before the question opens, and it stays locked. Relaxed is where you learn. Strict is where you find out what you can do on your own.">
        <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_1.12fr]">
          <div className="h-full">
            <div className="relative h-full overflow-hidden rounded-lg border border-sky-400/40 bg-card p-7 shadow-card glass">
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(420px_160px_at_20%_0%,rgba(56,189,248,.22),transparent_70%)]" />
              <div className="relative">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-sky-700 uppercase dark:text-sky-300"><Lightbulb size={14} aria-hidden="true" />Relaxed mode</span>
                    <h3 className="mt-1 text-[clamp(21px,2.1vw,27px)] leading-tight font-semibold tracking-[-0.03em]">Hints on.<br /><span className="bg-[linear-gradient(90deg,#38bdf8,#2dd4bf)] bg-clip-text text-transparent">Learn freely.</span></h3>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-pill border border-sky-400/50 bg-sky-400/10 px-3 py-1 text-xs font-bold text-sky-700 dark:text-sky-300"><Sparkles size={13} aria-hidden="true" />1× points</span>
                </div>
                <ul className="m-0 list-none p-0">
                  {[[Lightbulb, 'Hint ladder: nudge, idea, approach.'], [Play, 'Dry run: watch your code execute step by step.'], [Eye, 'See the first failing test case.'], [NotebookPen, 'Personal notes on every problem.']].map(([I, x]) => (
                    <li key={x} className="flex items-start gap-2.5 border-b border-line py-2.5 last:border-b-0"><I size={18} className="mt-0.5 shrink-0 text-sky-500 dark:text-sky-300" aria-hidden="true" />{x}</li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-wrap items-center gap-3 rounded-md border border-line bg-fill px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 rounded-pill border border-line-strong px-2.5 py-1 text-xs font-semibold text-muted">Practice solve</span>
                  <span className="text-[13px] text-muted">Standard score. Each hint costs a little of it.</span>
                </div>
              </div>
            </div>
          </div>

          <div className="h-full">
            <div className="strict-frame h-full">
              <div className="relative h-full overflow-hidden rounded-[calc(var(--radius-lg)-1.5px)] bg-[#0b0d16] p-7 text-white">
                <div className="strict-sweep" aria-hidden="true" />
                <div className="relative">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-[#ff8fa3] uppercase"><ShieldCheck size={14} aria-hidden="true" />Strict mode</span>
                      <h3 className="mt-1 text-[clamp(21px,2.1vw,27px)] leading-tight font-semibold tracking-[-0.03em]">No hints, no paste.<br /><span className="bg-[linear-gradient(90deg,#ff8fa3,#fbbf24)] bg-clip-text text-transparent">Just you.</span></h3>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-[linear-gradient(135deg,#ff4d6d,#f59e0b)] px-3 py-1 text-xs font-bold text-white shadow-[0_8px_24px_-8px_rgba(255,77,109,.8)]"><Flame size={13} aria-hidden="true" />1.5× points</span>
                  </div>
                  <ul className="m-0 list-none p-0">
                    {[[Maximize, 'Fullscreen only. No hints, no dry run.'], [Copy, 'Paste only from inside the editor itself.'], [Clock, 'Leave for more than 15 seconds twice and it locks.'], [ShieldCheck, 'Clean solves earn the verified mark on your profile.']].map(([I, x]) => (
                      <li key={x} className="flex items-start gap-2.5 border-b border-white/10 py-2.5 last:border-b-0"><I size={18} className="mt-0.5 shrink-0 text-[#ff8fa3]" aria-hidden="true" />{x}</li>
                    ))}
                  </ul>
                  <div className="mt-5 flex flex-wrap items-center gap-3 rounded-md border border-white/10 bg-white/5 px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 rounded-pill border border-emerald-400/50 bg-emerald-400/15 px-2.5 py-1 text-xs font-semibold text-emerald-300"><ShieldCheck size={13} aria-hidden="true" />Verified strict solve</span>
                    <span className="text-[13px] text-white/70">Most people practise with help. Strict is where you prove you don't need it.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-lg border border-line bg-card glass">
          <table className="w-full border-collapse text-[14px]">
            <caption className="sr-only">Relaxed and strict mode compared</caption>
            <thead>
              <tr className="border-b border-line text-left text-xs tracking-[0.08em] uppercase">
                <th scope="col" className="px-5 py-3 font-bold text-muted">At a glance</th>
                <th scope="col" className="w-[30%] px-5 py-3 font-bold text-sky-700 dark:text-sky-300"><span className="inline-flex items-center gap-1.5"><Lightbulb size={14} aria-hidden="true" />Relaxed</span></th>
                <th scope="col" className="w-[30%] px-5 py-3 font-bold text-[#c81e3a] dark:text-[#ff8fa3]"><span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} aria-hidden="true" />Strict</span></th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Hints and dry run', [true, 'Yes'], [false, 'None']],
                ['Paste from outside', [true, 'Allowed'], [false, 'Blocked']],
                ['Leaving the tab', [true, 'Fine'], [false, 'Locks after two leaves']],
                ['Points', [null, '1×'], [true, '1.5×']],
                ['Verified mark on profile', [false, 'No'], [true, 'Yes']],
              ].map(([label, r, s]) => (
                <tr key={label} className="border-b border-line last:border-b-0">
                  <th scope="row" className="px-5 py-2.5 text-left font-medium text-muted">{label}</th>
                  {[r, s].map(([ok, txt], k) => (
                    <td key={k} className="px-5 py-2.5">
                      <span className="inline-flex items-center gap-2">
                        {ok === true ? <Check size={16} className="text-success" aria-hidden="true" /> : ok === false ? <X size={16} className="text-subtle" aria-hidden="true" /> : <Minus size={16} className="text-subtle" aria-hidden="true" />}
                        <span className={cn(k === 1 && ok && 'font-semibold')}>{txt}</span>
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p data-quiet className="mt-5 w-fit text-[13px] text-subtle">Honest note: a browser cannot physically stop tab switching. Calibr8 detects it and reacts, and signals are combined into a fair, reversible risk score.</p>
      </Section>

      <Section id="inside" title="Coding is one round. Get ready for all of them." lead="Most campus drives run in this order. Calibr8 has practice for each step.">
        <PlacementRounds />
        <p data-quiet className="mt-8 mb-0 border-t border-line pt-6 text-[17px] font-medium tracking-[-0.01em]">Not sure where to start? <Link to="/prep" className="underline decoration-line-strong decoration-2 underline-offset-[6px] transition-colors hover:decoration-fg">Follow a study plan</Link>, <span className="text-muted">from a 14-day sprint to a full 8 weeks.</span></p>
      </Section>
      <CompanyWall />

      <Section id="concepts">
        <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div><ConceptVideo paused={paused} /></div>
          <div data-quiet>
            <h2 id="concepts-t" className={H2}>We teach how to think, not just what to type.</h2>
            <p className="text-[16px] text-muted">Anyone can show you the code. Our concept videos walk through the thinking that leads to it, so the next problem you have never seen still feels familiar.</p>
            <ol className="mt-5 mb-0 list-none border-t border-line p-0">
              {[
                [Eye, 'Notice', 'What is special about this input?'],
                [CircleHelp, 'Question', 'Which question rules out the most?'],
                [Lightbulb, 'Insight', 'The idea that makes it fast.'],
                [Waypoints, 'Apply', 'Where else the same idea works.'],
              ].map(([I, t, d]) => (
                <li key={t} className="grid grid-cols-[24px_96px_1fr] items-center gap-3 border-b border-line py-2.5 text-[15px]"><I size={19} aria-hidden="true" /><b>{t}</b><span className="text-muted">{d}</span></li>
              ))}
            </ol>
            <p className="mt-4 text-[13px] text-subtle">Short and visual, at 1×, 1.25× or 1.5×. A quick check at the end earns the completion tag.</p>
          </div>
        </div>
      </Section>

      <Section title="What bothers you elsewhere, fixed here." className="pb-0 max-md:pb-0" />
      <div className={WRAP}><PainMarquee /></div>

      <Section id="ranks">
        <div className="relative overflow-hidden rounded-xl border border-line-strong bg-card bg-grad-soft px-6 pt-10 pb-8 shadow-glow sm:px-10">
          <div className="relative">
            <div className="mx-auto max-w-[680px] text-center">
              <h2 id="ranks-t" className={H2}>Seven ranks. One honest climb.</h2>
              <p className="mx-auto m-0 max-w-[520px] text-balance text-[16px] text-muted">Everyone starts as a Beginner. Zenith takes a year or two of steady work.</p>
            </div>
            <RankStairs />
          </div>
        </div>
      </Section>

      <Closing />
    </div>
  );
}
