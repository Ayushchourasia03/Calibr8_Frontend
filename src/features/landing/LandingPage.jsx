import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import {
  ArrowRight, BookOpen, ChevronDown, Building2, CalendarCheck, Check, CircleHelp, GitBranch, Puzzle, Trophy, Video, Clock, Copy, Eye, Flame, Gem, Lightbulb, Maximize, Minus, NotebookPen, Play, ShieldCheck, Snowflake, Sparkles, Target, Waypoints, X, Zap,
} from 'lucide-react';
import { LANGUAGES } from '@/config';
import { Button, Card, Eyebrow, IconBox, Icon, Tag } from '@/components/ui';
import { cn } from '@/lib/utils';
import { LandingBackground } from './LandingBackground';
import { IntroSplash } from './IntroSplash';
import { ConceptVideo } from './ConceptVideo';
import { PainMarquee, RankStairs, Reveal, ScrollProgress } from './LandingParts';
import { RewardPips } from './ScoringExplorer';

const TICKER = [['Grid3x3', 'Arrays'], ['Type', 'Strings'], ['Hash', 'Hashing'], ['Layers', 'Sliding window'], ['RefreshCw', 'Recursion'], ['Table2', 'Dynamic programming'], ['Network', 'Trees'], ['Share2', 'Graphs'], ['Database', 'SQL'], ['Puzzle', 'Aptitude'], ['Box', 'OOPs'], ['Cpu', 'Operating systems'], ['Globe', 'Networks'], ['BookOpen', 'Verbal']];

function Section({ id, eyebrow, title, lead, children, className }) {
  return (
    <section id={id} aria-labelledby={id && `${id}-t`} className={cn('mx-auto max-w-[1360px] px-[8vw] py-18 max-md:px-5 max-md:py-14', className)}>
      {title && (
        <header className="mb-9 max-w-[720px]">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h2 id={id && `${id}-t`} className="mb-3 text-[clamp(32px,4vw,52px)] leading-[1.05] font-light tracking-[-0.04em]">{title}</h2>
          {lead && <p className="text-[17px] text-muted">{lead}</p>}
        </header>
      )}
      {children}
    </section>
  );
}
const B = ({ children }) => <b className="font-semibold text-grad">{children}</b>;

/** The way in, in the hero and again at the end of the page. */
function StartButtons() {
  return (
    <>
      <Button size="lg" to="/auth?mode=signup&next=/today">Try today’s question <ArrowRight size={18} aria-hidden="true" /></Button>
      <Button size="lg" variant="ghost" to="/problems">Browse problems first</Button>
    </>
  );
}

/** Feature cards: a bold headline with a few short points each. Second value: wide card on large screens. */
const FEATURES = [
  [CalendarCheck, 'One question. Your level. Every day.', ['Picked for about a 70% chance of success', 'No two students get the same question', 'Optional stretch questions when you want more'], true],
  [Target, 'Brute → Better → Optimal', ['Three tiers of tests per problem', 'Judged by real runs, not by reading code', 'Faster code earns more']],
  [ShieldCheck, 'Strict mode is proof', ['Fullscreen, no paste, no hints', 'Verified mark on your profile', '1.5× points for clean solves']],
  [Video, 'Learn how to think', ['Short visual concept videos', 'Notice, question, insight, apply', 'A quick check earns the completion tag']],
  [GitBranch, 'Every algorithm, visualised', ['Step-by-step walk-throughs', 'Complexity and trade-offs', 'Linked practice problems']],
  [BookOpen, 'CS fundamentals, sorted', ['Networks, DBMS, OS, OOPs, system design', 'Bite-sized lessons', 'Quick checks after each one']],
  [Puzzle, 'Aptitude and verbal too', ['Quant, logical reasoning and vocabulary', 'The rounds most students forget', 'Same daily, at-your-level rhythm']],
  [Building2, 'Prepare for any company', ['Search the company you are targeting', 'Every round, step by step', 'Resume checked against the job description'], true],
  [Trophy, 'Ranks that mean something', ['Beginner to Zenith, seven ranks', 'Money never buys rank', 'Streaks, coins and themes along the way']],
];

/** Text-only walk-through of the three tiers on one familiar problem. */
const APPROACHES = [
  ['Brute force', 'Check every pair of numbers.', [true, false, false], 1],
  ['Better', 'Sort the array, then walk two pointers inwards.', [true, true, false], 2],
  ['Optimal', 'One pass, remembering what you have seen in a hash map.', [true, true, true], 3],
];

function JudgeExample() {
  return (
    <div className="rounded-xl border border-line-strong bg-card-solid/90 p-6 shadow-pop glass">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold tracking-[0.09em] text-accent-text uppercase">Example</span>
        <Tag tone="easy">Easy</Tag>
      </div>
      <h3 className="mb-1 text-[22px]">Pair with target sum</h3>
      <p className="mb-5 text-[14px] text-muted">Find two numbers in the list that add up to the target. Three students, three ideas:</p>
      <ol className="m-0 grid list-none gap-3 p-0">
        {APPROACHES.map(([name, idea, tiers, pips]) => (
          <li key={name} className="rounded-lg border border-line bg-card px-4 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b className="text-[15px]">{name}</b>
              <span className="flex items-center gap-1.5">
                {tiers.map((ok, k) => (
                  <span key={k} className={cn('inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-[11.5px] font-semibold', ok ? 'bg-success-bg text-success' : 'bg-danger-bg text-danger')}>
                    {ok ? <Check size={11} strokeWidth={3} aria-hidden="true" /> : <X size={11} strokeWidth={3} aria-hidden="true" />}Tier {k + 1}
                  </span>
                ))}
              </span>
            </div>
            <p className="mt-1 mb-2 text-[13.5px] text-muted">{idea}</p>
            <div className="flex items-center gap-2 text-[12px] font-semibold text-subtle">
              <RewardPips n={pips} />
              {pips === 3 ? 'Full reward' : pips === 2 ? 'Bigger reward' : 'Base reward'}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 mb-0 text-[13px] text-muted">Every answer is correct. The judge simply gives bigger inputs at each tier, and only faster ideas finish in time.</p>
    </div>
  );
}

const WEEK = [['M', 'done'], ['T', 'done'], ['W', 'freeze'], ['T', 'done'], ['F', 'done'], ['S', 'done'], ['S', 'today']];

/** Decorative product preview for the hero: today's question, the tier it reached, the week. */
function HeroPreview() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[520px] animate-rise [animation-delay:.2s] lg:mr-0">
      <div className="glow-orb top-1/2 left-1/2 w-[115%] -translate-x-1/2 -translate-y-1/2 opacity-30" />
      <div className="relative rounded-xl border border-line-strong bg-card-solid/90 p-6 shadow-pop glass">
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.09em] text-accent-text uppercase"><CalendarCheck size={14} />Daily question</span>
        </div>
        <h3 className="text-[22px]">Longest Calm Window</h3>
        <div className="mt-2 mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted">
          <span>Sliding window</span>
          <Tag tone="medium">Medium</Tag>
          <span className="inline-flex items-center gap-1"><Sparkles size={13} />Optimal · x × 3+</span>
          <span className="inline-flex items-center gap-1 text-success"><ShieldCheck size={13} />Verified strict</span>
        </div>
        <div className="grid gap-2">
          {[['Tier 1', 'O(n²)', 0.3, 'x'], ['Tier 2', 'O(n log n)', 0.65, '2x+'], ['Tier 3', 'O(n)', 1, '3x+']].map(([t, n, v, p], i) => (
            <div key={t} className="grid grid-cols-[118px_1fr_36px] whitespace-nowrap items-center gap-3 rounded-md border border-success/35 bg-success-bg px-3 py-2.5 text-[13px]">
              <span><b>{t}</b> <span className="text-muted">{n}</span></span>
              <span className="h-1.5 overflow-hidden rounded-pill bg-fill-2"><span className="block h-full origin-left animate-grow rounded-pill bg-grad" style={{ width: `${v * 100}%`, animationDelay: `${0.5 + i * 0.15}s` }} /></span>
              <b className="text-right tabular-nums">{p}</b>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-line pt-4 pl-[230px] text-[13px] max-sm:pl-0">
          <span className="text-muted">Next up</span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-accent-text"><Play size={13} fill="currentColor" />Monotonic deque</span>
        </div>
      </div>

      <div className="absolute -bottom-12 -left-10 w-[260px] animate-float rounded-lg border border-line-strong bg-topbar p-4 shadow-pop glass max-sm:hidden">
        <div className="mb-3 flex items-center justify-between text-[13px]"><b>This week</b><span className="inline-flex items-center gap-1 text-muted"><Flame size={13} className="text-[#ff8a3d]" />12 days</span></div>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEK.map(([d, st], i) => (
            <span key={i} className="flex flex-col items-center gap-1 text-[10.5px] text-muted">
              <span className={cn('grid size-7 place-items-center rounded-[9px]', st === 'done' && 'bg-grad text-on-accent', st === 'freeze' && 'border border-sky-400/70 bg-sky-400/15 text-sky-400', st === 'today' && 'border border-dashed border-accent-2 text-accent-text')}>
                {st === 'done' && <Check size={12} strokeWidth={3} />}
                {st === 'freeze' && <Snowflake size={12} />}
              </span>
              {d}
            </span>
          ))}
        </div>
      </div>

      <div className="absolute -top-9 -right-6 animate-float rounded-lg border border-line-strong bg-topbar px-4 py-3 shadow-pop glass [animation-delay:-3s] max-sm:hidden">
        <span className="text-xs text-muted">Your tier</span>
        <div className="mt-1 flex items-center gap-2"><span className="tier-gem-spark size-6 rounded-[8px] bg-[image:var(--tier-c)]" /><b className="text-[17px]">Spark 2</b><span className="text-xs text-success">+86 this week</span></div>
      </div>
    </div>
  );
}

export function LandingPage() {
  const { hash, key } = useLocation();
  useEffect(() => {
    // `key` changes on every navigation, so clicking the same nav link twice still scrolls
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash, key]);

  return (
    <div className="relative isolate overflow-x-clip">
      <IntroSplash />
      <ScrollProgress />
      <LandingBackground />
      <section aria-labelledby="hero-t" className="mx-auto grid max-w-[1360px] items-center gap-16 px-[8vw] pt-20 pb-28 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] max-md:gap-12 max-md:px-5 max-md:pt-12 max-md:pb-20">
        <div className="relative z-2">
          <span className="mb-6 inline-flex animate-rise items-center gap-2 rounded-pill border border-line-strong bg-topbar py-1 pr-3.5 pl-1 text-[13px] text-muted glass">
            <span className="rounded-pill bg-fill-2 px-2.5 py-0.5 text-xs font-semibold text-accent-text">New</span>
            Placement prep that adapts to you
          </span>
          <h1 id="hero-t" className="mb-6 text-[clamp(52px,7vw,104px)] leading-[0.95] font-light tracking-[-0.05em]">
            <span className="inline-block animate-rise [animation-delay:.08s]">Get</span>{' '}
            <span className="inline-block animate-rise [animation-delay:.16s]">better</span>
            <br />
            <em className="text-grad-flow inline-block animate-rise font-semibold not-italic [animation-delay:.28s]">quietly.</em>
          </h1>
          <p className="mb-7 max-w-[500px] animate-rise text-[clamp(17px,1.4vw,19px)] leading-relaxed text-muted [animation-delay:.36s]">
            One personalised question a day, at exactly your level. Coding, SQL, aptitude, CS fundamentals and verbal, all in one place, so you improve without noticing the climb.
          </p>
          <div className="flex animate-rise flex-wrap gap-3 [animation-delay:.44s]"><StartButtons /></div>
          <div className="mt-6 flex animate-rise flex-wrap gap-x-5 gap-y-2 text-[13px] text-subtle [animation-delay:.52s]">
            {['No sign-up to look around', 'No entry test', `${LANGUAGES.length} languages`].map((t) => <span key={t} className="inline-flex items-center gap-1.5"><Check size={14} className="text-success" aria-hidden="true" />{t}</span>)}
          </div>
          <a href="#how" className="group mt-9 inline-flex animate-rise items-center gap-3 text-[14px] font-semibold text-muted no-underline [animation-delay:.6s] hover:text-fg max-md:mt-9">
            <span className="grid size-10 place-items-center rounded-full border border-line-strong bg-topbar glass transition-colors group-hover:border-accent">
              <ChevronDown size={18} aria-hidden="true" className="animate-nudge" />
            </span>
            Explore how it works
          </a>
        </div>
        <HeroPreview />
      </section>

      {/* The #how anchor wraps the topic ticker too, so jumping here never hides it under the sticky header */}
      <div id="how">
        <div aria-hidden="true" className="ticker-wrap overflow-hidden border-y border-line bg-topbar/40 py-3.5 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          <div className="flex w-max animate-ticker gap-10 font-semibold text-muted">
            {[...TICKER, ...TICKER].map(([i, t], k) => <span key={k} className="inline-flex items-center gap-2.5 whitespace-nowrap"><Icon name={i} size={15} />{t}</span>)}
          </div>
        </div>

        <Section id="how-it-works" eyebrow="How it works" title={<>The right question, <B>every day.</B></>} lead="Calibr8 quietly measures what you know per topic, then keeps every question hard enough to teach you something and easy enough to solve with real thinking.">
          <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-4">
            {[
              [Target, 'Pick a topic and a level', 'Arrays, SQL, Aptitude and more. Easy, Medium or Hard. No entry test.'],
              [CalendarCheck, 'Get your daily question', 'Chosen for about a 70% chance of success. No two students get the same one.'],
              [Zap, 'Stretch if you want', 'Optional, chained, slightly harder. Failing a stretch never costs you anything.'],
              [Gem, 'Earn your rank', 'Everyone starts as a Beginner. Steady work unlocks seven ranks, from Seed all the way to Zenith.'],
            ].map(([I, t, d], i) => (
              <Reveal as="li" key={t} delay={i * 110}>
                <Card as="div" className="h-full transition duration-200 hover:-translate-y-1 hover:border-accent/50 hover:shadow-glow">
                  <span className="mb-4 block font-mono text-[13px] font-bold tracking-[0.1em] text-accent-text">{String(i + 1).padStart(2, '0')}</span>
                  <IconBox className="mb-4"><I size={18} aria-hidden="true" /></IconBox>
                  <h3 className="text-[17px]">{t}</h3>
                  <p className="text-[13px] text-muted">{d}</p>
                </Card>
              </Reveal>
            ))}
          </ol>
        </Section>
      </div>

      <Section id="features" eyebrow="What you get" title={<>Everything placement prep needs, <B>in one place.</B></>} lead="Built around one idea: practise a little every day, at the right level, and let the progress add up.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([I, t, points], i) => (
            <Reveal key={t} delay={(i % 3) * 80} className="h-full">
              <Card as="div" pad="sm" className="group flex h-full gap-4 transition duration-200 hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-glow">
                <IconBox><I size={18} aria-hidden="true" /></IconBox>
                <div className="min-w-0">
                  <h3 className="mb-1.5 text-[17px] leading-tight">{t}</h3>
                  <ul className="m-0 grid list-none gap-0.5 p-0">
                    {points.map((pt) => (
                      <li key={pt} className="flex items-start gap-1.5 text-[12.5px] text-muted">
                        <Check size={12} strokeWidth={3} className="mt-[3px] shrink-0 text-accent-text" aria-hidden="true" />{pt}
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section id="scoring">
        <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <Eyebrow>Solution quality scoring</Eyebrow>
            <h2 id="scoring-t" className="mb-3 text-[clamp(32px,4vw,52px)] leading-[1.05] font-light tracking-[-0.04em]">Brute force, better, <B>optimal.</B></h2>
            <p className="text-[17px] text-muted">Your code runs against three tiers of tests, each bigger than the last. The further it gets before the time limit, the more it earns. Judged by real runs, never by reading your code.</p>
            <ol className="relative mt-7 grid list-none gap-3 p-0 before:absolute before:top-6 before:bottom-6 before:left-[19px] before:w-px before:bg-[linear-gradient(#f59e0b,#a78bfa,#34d399)]">
              {[
                ['1', 'Brute force', 'The obvious approach. Clears the small tests.', 1, 'Base reward', '#f59e0b'],
                ['2', 'Better', 'A smarter idea. Survives the larger tests.', 2, 'Bigger reward', '#a78bfa'],
                ['3', 'Optimal', 'The best approach. Clears even the huge tests.', 3, 'Full reward', '#34d399'],
              ].map(([n, t, d, pips, r, c]) => (
                <li key={n} className="relative flex items-center gap-4">
                  <span className="relative z-1 grid size-10 shrink-0 place-items-center rounded-full border-2 bg-bg font-mono text-sm font-bold" style={{ borderColor: c, color: c, boxShadow: `0 0 18px ${c}55` }}>{n}</span>
                  <div className="flex flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-lg border border-line bg-card px-4 py-3 glass">
                    <span><b className="text-[15px]">{t}</b><br /><span className="text-[13px] text-muted">{d}</span></span>
                    <span className="flex flex-col items-end gap-1"><RewardPips n={pips} /><span className="text-[11.5px] font-semibold text-subtle">{r}</span></span>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex gap-3 rounded-lg border border-dashed border-line-strong px-4 py-3">
              <Target size={18} className="mt-0.5 shrink-0 text-accent-text" aria-hidden="true" />
              <p className="m-0 text-[13.5px] text-muted"><b className="text-fg">Only one way to solve it?</b> Some problems have no slower correct approach. There, a correct answer is the optimal answer and earns the full reward straight away.</p>
            </div>
          </Reveal>
          <Reveal delay={150}><JudgeExample /></Reveal>
        </div>
      </Section>

      <Section id="modes" eyebrow="Two modes" title={<>Learn in relaxed. <B>Prove it in strict.</B></>} lead="You pick the mode before the question opens, and it stays locked. Relaxed is where you learn. Strict is where you find out what you can do on your own.">
        <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_1.12fr]">
          <Reveal className="h-full">
            <div className="relative h-full overflow-hidden rounded-lg border border-sky-400/40 bg-card p-7 shadow-card glass">
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(420px_160px_at_20%_0%,rgba(56,189,248,.22),transparent_70%)]" />
              <div className="relative">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-sky-500 uppercase dark:text-sky-300"><Lightbulb size={14} aria-hidden="true" />Relaxed mode</span>
                    <h3 className="mt-1 text-[clamp(26px,3vw,36px)] leading-tight font-semibold tracking-[-0.03em]">Hints on.<br /><span className="bg-[linear-gradient(90deg,#38bdf8,#2dd4bf)] bg-clip-text text-transparent">Learn freely.</span></h3>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-pill border border-sky-400/50 bg-sky-400/10 px-3 py-1 text-xs font-bold text-sky-600 dark:text-sky-300"><Sparkles size={13} aria-hidden="true" />Learning</span>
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
          </Reveal>

          <Reveal delay={150} className="h-full">
            <div className="strict-frame h-full">
              <div className="relative h-full overflow-hidden rounded-[calc(var(--radius-lg)-1.5px)] bg-[#0b0d16] p-7 text-white">
                <div className="strict-sweep" aria-hidden="true" />
                <div className="relative">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-[#ff8fa3] uppercase"><ShieldCheck size={14} aria-hidden="true" />Strict mode</span>
                      <h3 className="mt-1 text-[clamp(26px,3vw,36px)] leading-tight font-semibold tracking-[-0.03em]">No hints, no paste.<br /><span className="bg-[linear-gradient(90deg,#ff8fa3,#fbbf24)] bg-clip-text text-transparent">Just you.</span></h3>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-[linear-gradient(135deg,#ff4d6d,#f59e0b)] px-3 py-1 text-xs font-bold text-white shadow-[0_8px_24px_-8px_rgba(255,77,109,.8)]"><Flame size={13} aria-hidden="true" />Bonus score</span>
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
          </Reveal>
        </div>

        <Reveal delay={200} className="mt-6 overflow-hidden rounded-lg border border-line bg-card glass">
          <table className="w-full border-collapse text-[14px]">
            <caption className="sr-only">Relaxed and strict mode compared</caption>
            <thead>
              <tr className="border-b border-line text-left text-xs tracking-[0.08em] uppercase">
                <th scope="col" className="px-5 py-3 font-bold text-subtle">At a glance</th>
                <th scope="col" className="w-[30%] px-5 py-3 font-bold text-sky-600 dark:text-sky-300"><span className="inline-flex items-center gap-1.5"><Lightbulb size={14} aria-hidden="true" />Relaxed</span></th>
                <th scope="col" className="w-[30%] px-5 py-3 font-bold text-[#e5384f] dark:text-[#ff8fa3]"><span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} aria-hidden="true" />Strict</span></th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Hints and dry run', [true, 'Yes'], [false, 'None']],
                ['Paste from outside', [true, 'Allowed'], [false, 'Blocked']],
                ['Leaving the tab', [true, 'Fine'], [false, 'Locks after two leaves']],
                ['Score', [null, 'Standard'], [true, 'Bonus']],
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
        </Reveal>
        <p className="mt-5 text-[13px] text-subtle">Honest note: a browser cannot physically stop tab switching. Calibr8 detects it and reacts, and signals are combined into a fair, reversible risk score.</p>
      </Section>

      <Section id="concepts">
        <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
          <Reveal><ConceptVideo /></Reveal>
          <Reveal delay={150}>
            <Eyebrow>Concept videos</Eyebrow>
            <h2 className="mb-3 text-[clamp(32px,4vw,52px)] leading-[1.05] font-light tracking-[-0.04em]">We teach how to think, <B>not just what to type.</B></h2>
            <p className="text-[17px] text-muted">Anyone can show you the code. Our concept videos walk through the thinking that leads to it, so the next problem you have never seen still feels familiar.</p>
            <ol className="mt-6 grid list-none gap-2 p-0">
              {[
                [Eye, 'Notice', 'What is special about this input?'],
                [CircleHelp, 'Question', 'Which question rules out the most?'],
                [Lightbulb, 'Insight', 'The idea that makes it fast.'],
                [Waypoints, 'Apply', 'Where else the same idea works.'],
              ].map(([I, t, d], i) => (
                <li key={t} className="flex items-center gap-3 rounded-lg border border-line bg-card px-3.5 py-2.5 glass">
                  <span className="font-mono text-[12px] font-bold text-subtle">{String(i + 1).padStart(2, '0')}</span>
                  <IconBox size="sm"><I size={16} aria-hidden="true" /></IconBox>
                  <span><b>{t}</b> <span className="text-muted">· {d}</span></span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-[13px] text-subtle">Short and visual, at 1×, 1.25× or 1.5×. A quick check at the end earns the completion tag.</p>
          </Reveal>
        </div>
      </Section>

      <Section eyebrow="Why Calibr8" title={<>What bothers you elsewhere, <B>fixed here.</B></>} lead="The things students tell us they hate about practice sites, and what we do about each one." className="pb-8 max-md:pb-6" />
      <Reveal className="mx-auto max-w-[1360px] px-[8vw] max-md:px-5"><PainMarquee /></Reveal>


      <Section id="ranks">
        <Reveal className="relative overflow-hidden rounded-xl border border-line-strong bg-card bg-grad-soft px-6 pt-16 pb-10 shadow-glow sm:px-10">
          <div className="glow-orb top-0 left-1/2 w-[620px] -translate-x-1/2 -translate-y-1/2 opacity-40" aria-hidden="true" />
          <div className="landing-bg__grid opacity-60" style={{ '--cell': '48px' }} aria-hidden="true" />
          <div className="relative">
            <div className="mx-auto max-w-[640px] text-center">
              <Eyebrow className="mb-3">Seven ranks. One honest climb.</Eyebrow>
              <h2 id="ranks-t" className="text-[clamp(40px,6vw,76px)] leading-[0.98] font-light tracking-[-0.05em]">Find your rank.<br /><span className="text-grad-flow font-semibold">Beginner to Zenith.</span></h2>
              <p className="mx-auto mt-4 mb-0 max-w-[500px] text-[17px] text-muted">Everyone starts as a Beginner. Each rank means you can actually do something new, and Zenith takes a year or two of steady, honest work.</p>
            </div>
            <RankStairs />
          </div>
        </Reveal>
      </Section>

      <section aria-labelledby="start-t" className="mx-auto max-w-[1360px] px-[8vw] pt-4 max-md:px-5">
        <Reveal className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 border-t border-line-strong pt-10">
          <div>
            <h2 id="start-t" className="m-0 text-[clamp(26px,3vw,38px)] leading-tight font-light tracking-[-0.035em]">Your first question is <B>already picked.</B></h2>
            <p className="m-0 mt-2 text-[16px] text-muted">Look around freely. You only need an account to run and save your code.</p>
          </div>
          <div className="flex flex-wrap gap-3"><StartButtons /></div>
        </Reveal>
      </section>
    </div>
  );
}
