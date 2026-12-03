import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import {
  ArrowRight, CalendarCheck, Check, Clock, Copy, Eye, Flame, Gem, Lightbulb, Maximize, NotebookPen, Play, ShieldCheck, Snowflake, Sparkles, Target, Zap,
} from 'lucide-react';
import { LANGUAGES } from '@/config';
import { Accordion, Button, Card, Eyebrow, IconBox, Icon, ProgressBar, Tag, TierLadder } from '@/components/ui';
import { cn } from '@/lib/utils';
import { LandingBackground } from './LandingBackground';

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
          <span className="inline-flex items-center gap-1"><Sparkles size={13} />+37.5 points</span>
          <span className="inline-flex items-center gap-1 text-success"><ShieldCheck size={13} />Verified strict</span>
        </div>
        <div className="grid gap-2">
          {[['Tier 1', 'O(n²)', 0.3, '7.5'], ['Tier 2', 'O(n log n)', 0.65, '16'], ['Tier 3', 'O(n)', 1, '25']].map(([t, n, v, p], i) => (
            <div key={t} className="grid grid-cols-[118px_1fr_28px] whitespace-nowrap items-center gap-3 rounded-md border border-success/35 bg-success-bg px-3 py-2.5 text-[13px]">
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
              <span className={cn('grid size-7 place-items-center rounded-[9px]', st === 'done' && 'bg-grad text-white', st === 'freeze' && 'border border-sky-400/70 bg-sky-400/15 text-sky-400', st === 'today' && 'border border-dashed border-accent-2 text-accent-text')}>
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
        <div className="mt-1 flex items-center gap-2"><span className="tier-gem-spark size-6 rounded-[8px] bg-[image:var(--tier-c)]" /><b className="text-[17px]">Spark</b><span className="text-xs text-success">+86 this week</span></div>
      </div>
    </div>
  );
}

export function LandingPage() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }, [hash]);

  return (
    <div className="relative isolate overflow-x-clip">
      <LandingBackground />
      <section aria-labelledby="hero-t" className="mx-auto grid max-w-[1360px] items-center gap-16 px-[8vw] pt-20 pb-28 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] max-md:gap-12 max-md:px-5 max-md:pt-12 max-md:pb-20">
        <div className="relative z-2">
          <span className="mb-6 inline-flex animate-rise items-center gap-2 rounded-pill border border-line-strong bg-topbar py-1 pr-3.5 pl-1 text-[13px] text-muted glass">
            <span className="rounded-pill bg-fill-2 px-2.5 py-0.5 text-xs font-semibold text-accent-text">New</span>
            Placement prep that adapts to you
          </span>
          <h1 id="hero-t" className="mb-6 animate-rise text-[clamp(52px,7vw,104px)] leading-[0.95] font-light tracking-[-0.05em] [animation-delay:.08s]">
            Get better<br /><em className="font-semibold not-italic text-grad">quietly.</em>
          </h1>
          <p className="mb-8 max-w-[500px] animate-rise text-[clamp(17px,1.4vw,19px)] leading-relaxed text-muted [animation-delay:.16s]">
            One personalised question a day, at exactly your level. Coding, SQL, aptitude, CS fundamentals and verbal, all in one place, so you improve without noticing the climb.
          </p>
          <div className="flex animate-rise flex-wrap items-center gap-3 [animation-delay:.24s]">
            <Button size="lg" to="/auth">Start free <ArrowRight size={18} aria-hidden="true" /></Button>
            <Button size="lg" variant="ghost" href="#how" className="bg-topbar glass">See how it works</Button>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-subtle">
            {['No entry test', '19 languages', 'Money never buys rank'].map((t) => <span key={t} className="inline-flex items-center gap-1.5"><Check size={14} className="text-success" aria-hidden="true" />{t}</span>)}
          </div>
        </div>
        <HeroPreview />
      </section>

      <div aria-hidden="true" className="overflow-hidden border-y border-line py-3.5 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
        <div className="flex w-max animate-ticker gap-10 font-semibold text-muted">
          {[...TICKER, ...TICKER].map(([i, t], k) => <span key={k} className="inline-flex items-center gap-2.5 whitespace-nowrap"><Icon name={i} size={15} />{t}</span>)}
        </div>
      </div>

      <Section id="how" eyebrow="How it works" title={<>The right question, <B>every day.</B></>} lead="Calibr8 quietly measures what you know per topic, then keeps every question hard enough to teach you something and easy enough to solve with real thinking.">
        <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-4">
          {[
            [Target, 'Pick a topic and a level', 'Arrays, SQL, Aptitude and more. Easy, Medium or Hard. No entry test.'],
            [CalendarCheck, 'Get your daily question', 'Chosen for about a 70% chance of success. No two students get the same one.'],
            [Zap, 'Stretch if you want', 'Optional, chained, slightly harder. Failing a stretch never costs you anything.'],
            [Gem, 'Reveal your tier', 'After about 10 to 15 days of calibration you find out where you stand: Seed to Zenith.'],
          ].map(([I, t, d], i) => (
            <Card as="li" key={t}>
              <span className="mb-4 block font-mono text-[13px] font-bold tracking-[0.1em] text-accent-text">{String(i + 1).padStart(2, '0')}</span>
              <IconBox className="mb-4"><I size={18} aria-hidden="true" /></IconBox>
              <h3 className="text-[17px]">{t}</h3>
              <p className="text-[13px] text-muted">{d}</p>
            </Card>
          ))}
        </ol>
      </Section>

      <Section id="scoring">
        <div className="grid items-center gap-6 lg:grid-cols-2">
          <div>
            <Eyebrow>Solution quality scoring</Eyebrow>
            <h2 id="scoring-t" className="mb-3 text-[clamp(32px,4vw,52px)] leading-[1.05] font-light tracking-[-0.04em]">Brute force, better, <B>optimal.</B></h2>
            <p className="text-[17px] text-muted">Every problem has three tiers of tests. Points depend on the highest tier your code fully passes, judged by real runs, not by guessing from the code.</p>
            <ul className="mt-6 space-y-2.5 p-0">
              {[['Tier 1', 'small inputs. A brute force solution passes.'], ['Tier 2', 'larger inputs. Brute force times out, a better idea passes.'], ['Tier 3', 'large inputs with tight limits. Only the optimal approach passes.']].map(([a, b]) => (
                <li key={a} className="flex gap-2.5"><Check size={18} className="mt-0.5 shrink-0 text-success" aria-hidden="true" /><span><b>{a}</b>: {b}</span></li>
              ))}
            </ul>
          </div>
          <Card variant="feature">
            <div className="mb-3 flex items-start justify-between"><div><Eyebrow>Example</Eyebrow><h3 className="text-[17px]">Longest Calm Window · 25 points</h3></div><Tag tone="medium">Medium</Tag></div>
            <TierLadder rungs={[{ tier: 1, note: 'O(n²)', points: 7.5, reached: true }, { tier: 2, note: 'O(n log n)', points: 16, reached: true }, { tier: 3, note: 'O(n)', points: 25, reached: true }]} />
            <p className="mt-4 text-[13px] text-muted">Come back later to improve a Tier 1 solve. Only the difference is added.</p>
          </Card>
        </div>
      </Section>

      <Section id="modes" eyebrow="Two modes" title={<>Learn in relaxed. <B>Prove it in strict.</B></>} lead="You choose the mode before the question opens, and it stays locked.">
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ['Relaxed', 'For learning', '1.0×', 'text-accent-text', '', [[Lightbulb, 'Hint ladder: nudge, idea, approach (each costs a little score)'], [Play, 'Dry run: watch your own code execute step by step'], [Eye, 'See the first failing test case'], [NotebookPen, 'Personal notes on every problem']]],
            ['Strict', 'For proof', '1.5×', 'text-danger', 'danger', [[Maximize, 'Fullscreen only, no hints, no dry run'], [Copy, 'Paste only from inside the editor itself'], [Clock, 'Leave for more than 15 seconds twice and the question locks'], [ShieldCheck, 'Clean solves earn the verified mark on your profile']]],
          ].map(([t, s, m, mc, v, items]) => (
            <Card key={t} variant={v || 'default'}>
              <div className="mb-3 flex items-start justify-between"><div><h3 className="text-[17px]">{t}</h3><p className="m-0 text-[13px] text-muted">{s}</p></div><span className={cn('font-display text-6xl font-light tracking-[-0.05em]', mc)}>{m}</span></div>
              <ul className="m-0 list-none p-0">
                {items.map(([I, x]) => <li key={x} className="flex items-start gap-2.5 border-b border-line py-2 last:border-b-0"><I size={18} className="mt-0.5 shrink-0" aria-hidden="true" />{x}</li>)}
              </ul>
            </Card>
          ))}
        </div>
        <p className="mt-4 text-[13px] text-subtle">Honest note: a browser cannot physically stop tab switching. Calibr8 detects it and reacts, and signals are combined into a fair, reversible risk score.</p>
      </Section>

      <Section>
        <div className="grid items-center gap-6 lg:grid-cols-2">
          <Link to="/videos/monotonic-deque" aria-label="Watch a sample concept video" className="relative grid aspect-video place-items-center overflow-hidden rounded-xl border border-line-strong bg-card-solid shadow-glow" style={{ backgroundImage: 'radial-gradient(600px 300px at 30% 30%, color-mix(in srgb, var(--accent) 45%, transparent), transparent 70%), radial-gradient(500px 300px at 80% 80%, color-mix(in srgb, var(--accent-3) 40%, transparent), transparent 70%)' }}>
            <span className="grid size-21 place-items-center rounded-full bg-white/95 text-[#0a1530] shadow-[0_20px_50px_-10px_rgba(0,0,0,.6)] transition hover:scale-105"><Play size={32} fill="currentColor" className="ml-1" aria-hidden="true" /></span>
          </Link>
          <div>
            <Eyebrow>Concept videos</Eyebrow>
            <h2 className="mb-3 text-[clamp(32px,4vw,52px)] leading-[1.05] font-light tracking-[-0.04em]">Taught by a person, <B>not a prompt.</B></h2>
            <p className="text-[17px] text-muted">Before each big idea, a short concept video made by the founder explains the thought process. A quick check afterwards earns the completion tag.</p>
            <ul className="mt-4 space-y-2 p-0">
              {['Speeds 1×, 1.25× and 1.5× only', 'Plus an Algorithms library with visual walk-throughs'].map((t) => <li key={t} className="flex gap-2.5"><Check size={18} className="text-success" aria-hidden="true" />{t}</li>)}
            </ul>
          </div>
        </div>
      </Section>

      <Section eyebrow="Company tracks" title={<>A ladder that <B>opens as you grow.</B></>} lead="From service-company style tests to top-tier style interviews. Each track opens at 70% readiness.">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[['Service-company style', 0.86], ['Mid-tier product style', 0.72], ['Big-tech style', 0.48], ['Top-tier style', 0.21]].map(([n, v]) => (
            <Card key={n}>
              <Tag tone={v >= 0.7 ? 'ok' : 'default'}>{v >= 0.7 ? 'Open' : 'Locked'}</Tag>
              <h3 className="mt-3 text-[17px]">{n}</h3>
              <ProgressBar className="mt-3" value={v} mark={0.7} label={`${n} readiness`} />
              <p className="mt-2 text-[13px] text-muted">{Math.round(v * 100)}% ready in the demo profile</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section>
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <Eyebrow>Fair by design</Eyebrow>
            <h2 className="mb-3 text-[clamp(32px,4vw,52px)] leading-[1.05] font-light tracking-[-0.04em]">Questions, <B>answered.</B></h2>
            <p className="text-[17px] text-muted">Two currencies keep it honest: score decides rank and is never spent. Coins buy cosmetics and help tools.</p>
          </div>
          <div>
            <Accordion defaultOpen summary="Can I pay to rank higher?">No. Money can only buy coins and cosmetics. Score and rating are earned inside the platform and can be verified.</Accordion>
            <Accordion summary="Is there an entry test?">No. Pick a topic and a level and you get your first question straight away, chosen to be at or just above your level.</Accordion>
            <Accordion summary="What does strict mode collect?">Only counts and timings: paste attempts, tab leaves, fullscreen exits and typing timing summaries. Never your code as telemetry and never which keys you pressed.</Accordion>
            <Accordion summary="Which languages are supported?">{LANGUAGES.join(', ')}.</Accordion>
            <Accordion summary="Do company tracks use real company questions?">No. Tracks are labelled “style of” and are built from public patterns and formats. Calibr8 is not affiliated with any company.</Accordion>
          </div>
        </div>
      </Section>

      <Section>
        <div className="relative overflow-hidden rounded-xl border border-line-strong bg-card bg-grad-soft px-6 py-20 text-center shadow-glow">
          <div className="glow-orb top-1/2 left-1/2 w-[520px] -translate-x-1/2 -translate-y-1/2 opacity-35" aria-hidden="true" />
          <div className="relative">
            <h2 className="text-[clamp(36px,5vw,64px)] leading-none font-light tracking-[-0.045em]">Find your rank.<br />Seed to Zenith.</h2>
            <p className="mt-4 mb-6 text-[17px] text-muted">Free to start. Your first question is ready in under a minute.</p>
            <Button size="lg" to="/auth">Create your account <ArrowRight size={18} aria-hidden="true" /></Button>
          </div>
        </div>
      </Section>
    </div>
  );
}

