import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Check, X } from 'lucide-react';
import { useStudySubjects } from '@/api/hooks';
import { COMPANIES, CompanyTile } from '@/features/tracks';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/* A campus drive in the order it happens. The rail fills as you scroll through the rounds. */

const SKILLS = [['Java', true], ['SQL', true], ['Data structures', true], ['REST APIs', false], ['Git', true], ['Spring Boot', false]];

function ResumeCheck() {
  const have = SKILLS.filter(([, ok]) => ok).length;
  return (
    <div>
      <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-3 p-0 text-[17px] font-medium tracking-[-0.01em]">
        {SKILLS.map(([s, ok]) => <li key={s} className={cn('inline-flex items-center gap-2', !ok && 'text-muted')}>{ok ? <Check size={18} strokeWidth={3} className="text-success" aria-label="Found" /> : <X size={18} strokeWidth={3} className="text-danger" aria-label="Missing" />}{s}</li>)}
      </ul>
      <p className="mt-5 mb-0 text-[15px] text-muted">Example: this resume shows {have} of the {SKILLS.length} skills the job asks for.</p>
    </div>
  );
}

const OPTIONS = ['10 km/h', '24 km/h', '36 km/h', '54 km/h'];
const ANSWER = 2;

function AptitudeQuestion() {
  const [pick, setPick] = useState(null);
  const right = pick === ANSWER;
  return (
    <div>
      <p id="apt-q" className="m-0 max-w-[560px] text-[17px] leading-snug font-medium tracking-[-0.01em]">A train 150 m long passes a pole in 15 seconds. How fast is it going?</p>
      <div role="group" aria-labelledby="apt-q" className="mt-5 flex flex-wrap gap-2.5">
        {OPTIONS.map((o, i) => (
          <button key={o} type="button" aria-pressed={pick === i} onClick={() => setPick(i)} className={cn('min-h-11 cursor-pointer rounded-md border px-5 text-[15px] font-semibold transition-[scale,background-color,border-color,color] duration-150 ease-out active:scale-[0.97]', pick !== i ? 'border-line-strong hover:bg-fill-2' : right ? 'border-success bg-success-bg text-success' : 'border-danger bg-danger-bg text-danger')}>{o}</button>
        ))}
      </div>
      <p role="status" className="mt-4 mb-0 min-h-[48px] text-[15px] text-muted">
        {pick === null ? 'Try it. Pick an answer.' : right ? 'Correct. 150 ÷ 15 is 10 m/s, and 10 × 3.6 is 36 km/h.' : pick === 0 ? 'Close. That is the speed in metres per second. Multiply by 3.6.' : 'Not quite. Divide the length by the time, then multiply by 3.6.'}
      </p>
    </div>
  );
}

const BARS = [3, 7, 11, 15, 19, 24, 28, 33, 41];
const STEPS = [
  [0, 8, 4, '19 is too small, so skip the left half.'],
  [5, 8, 6, 'Found 28 in two looks instead of seven.'],
];

/** Binary search for 28, one step at a time. The visitor drives it. */
function SearchSteps() {
  const [step, setStep] = useState(0);
  const [lo, hi, mid, note] = STEPS[step];
  const found = step === STEPS.length - 1;
  return (
    <div>
      <div role="img" aria-label={`Looking for 28 in a sorted list. ${note}`} className="flex h-32 max-w-[620px] items-end gap-2 max-md:gap-1.5">
        {BARS.map((v, k) => (
          <span key={v} className={cn('grid flex-1 items-end justify-items-center rounded-t-sm pb-2 font-mono text-[13px] font-bold transition-[background-color,opacity,color] duration-300 max-md:text-[11px]', k < lo || k > hi ? 'bg-fill-2 text-subtle opacity-35' : k !== mid ? 'bg-fill-2 text-muted' : found ? 'bg-(image:--cool) text-white' : 'bg-(image:--mid) text-white')} style={{ height: 30 + v * 2.3 }}>{v}</span>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" onClick={() => setStep((s) => (s + 1) % STEPS.length)} className="min-h-11 cursor-pointer rounded-md border border-line-strong px-5 text-[15px] font-semibold transition-[scale,background-color] duration-150 ease-out hover:bg-fill-2 active:scale-[0.97]">{found ? 'Start again' : 'Next step'}</button>
        <p role="status" className="m-0 text-[15px] text-muted">{note}</p>
      </div>
    </div>
  );
}

function Subjects() {
  const subjects = useStudySubjects().data ?? [];
  return (
    <ul className="m-0 min-h-[230px] list-none p-0">
      {subjects.map((s) => (
        <li key={s.slug} className="border-b border-line last:border-b-0">
          <Link to={`/study/${s.slug}`} className="group/s flex min-h-11 items-center justify-between gap-4 py-2 text-[17px] font-medium tracking-[-0.01em] no-underline">{s.name}<ArrowRight size={18} aria-hidden="true" className="text-subtle transition-[translate,color] duration-200 ease-out group-hover/s:translate-x-1 group-hover/s:text-fg" /></Link>
        </li>
      ))}
    </ul>
  );
}

const ROUNDS = [
  { title: 'Resume shortlist', text: 'Paste the job description. See which skills your resume is missing before a recruiter does.', to: '/tracks', cta: 'Check your resume', Demo: ResumeCheck },
  { title: 'Aptitude test', text: 'Numbers, logic and English. The round most students forget to practise.', to: '/practice', cta: 'Practise aptitude', Demo: AptitudeQuestion },
  { title: 'Coding round', text: 'Watch an algorithm work before you write it. Then solve today\'s question.', to: '/algorithms', cta: 'See the algorithms', Demo: SearchSteps },
  { title: 'Technical interview', text: 'Short lessons on the subjects interviewers ask about, each with a quick check.', to: '/study', cta: 'All subjects', Demo: Subjects },
];

export function PlacementRounds() {
  const root = useRef(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo('.pr-fill', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.pr-list', start: 'top 60%', end: 'bottom 60%', scrub: true } });
      gsap.utils.toArray('.pr-round').forEach((el) => {
        ScrollTrigger.create({ trigger: el, start: 'top 60%', end: 'max', onToggle: (s) => el.toggleAttribute('data-on', s.isActive || s.progress === 1) });
      });
    });
    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.utils.toArray('.pr-round').forEach((el) => el.setAttribute('data-on', ''));
    });
  }, { scope: root });
  return (
    <div ref={root}>
      <ol className="pr-list relative m-0 list-none p-0 pl-14 max-md:pl-10">
        <span aria-hidden="true" className="absolute top-2 bottom-0 left-[17px] w-0.5 bg-line-strong max-md:left-[13px]"><i className="pr-fill block size-full origin-top bg-[linear-gradient(180deg,var(--k0),var(--k1),var(--k2),var(--k3))]" /></span>
        {ROUNDS.map(({ title, text, to, cta, Demo }, i) => (
          <li key={title} className="pr-round group/r relative pb-14 last:pb-2 max-md:pb-11">
            <span aria-hidden="true" className="absolute top-0.5 -left-14 grid size-9 place-items-center rounded-full border-2 border-line-strong bg-bg text-[15px] font-bold text-muted transition-colors duration-200 group-data-on/r:border-(--c) group-data-on/r:bg-(--c) group-data-on/r:text-white max-md:-left-10 max-md:size-7 max-md:text-[13px]" style={{ '--c': `color-mix(in oklab, var(--k${i}) 72%, #10131c)` }}>{i + 1}</span>
            <div className="grid gap-x-16 gap-y-5 lg:grid-cols-[0.8fr_1.2fr]">
              <div>
                <h3 className="m-0 text-[22px] leading-tight font-semibold tracking-[-0.025em]">{title}</h3>
                <p className="mt-2 mb-3 max-w-[380px] text-[15.5px] leading-relaxed text-muted">{text}</p>
                <Link to={to} className="font-semibold underline decoration-line-strong decoration-2 underline-offset-[6px] transition-colors hover:decoration-fg">{cta}</Link>
              </div>
              <Demo />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

const TOP = [...COMPANIES].sort((a, b) => b.size - a.size || a.name.localeCompare(b.name)).slice(0, 44);
const ROWS = [TOP.slice(0, 22), TOP.slice(22)];

/** Two rows of companies that slide past each other as the page scrolls. */
export function CompanyWall() {
  const root = useRef(null);
  useEffect(() => {
    // Late content changes the page height; keep every scroll-linked section measured correctly.
    if (typeof ResizeObserver === 'undefined') return undefined;
    let id = 0;
    const ro = new ResizeObserver(() => { clearTimeout(id); id = setTimeout(() => ScrollTrigger.refresh(), 150); });
    ro.observe(document.body);
    return () => { clearTimeout(id); ro.disconnect(); };
  }, []);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const scrollTrigger = { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: 0.5 };
      gsap.fromTo('.cw-0', { xPercent: 0 }, { xPercent: -22, ease: 'none', scrollTrigger });
      gsap.fromTo('.cw-1', { xPercent: -22 }, { xPercent: 0, ease: 'none', scrollTrigger: { ...scrollTrigger } });
    });
  }, { scope: root });
  return (
    <section ref={root} aria-labelledby="companies-t" className="overflow-hidden border-y border-line bg-card py-10">
      <div className="mx-auto mb-7 flex w-full max-w-[1280px] flex-wrap items-end justify-between gap-x-10 gap-y-5 px-6 max-md:px-5">
        <h2 id="companies-t" className="m-0 max-w-[720px] text-[clamp(24px,2.4vw,32px)] leading-tight font-semibold tracking-[-0.035em] text-balance">See how {COMPANIES.length} companies run their rounds.</h2>
        <Link to="/tracks" className="inline-flex min-h-11 items-center rounded-pill border border-line-strong px-6 font-semibold no-underline transition-colors hover:bg-fill-2">Find your company</Link>
      </div>
      <div aria-hidden="true" className="grid gap-4">
        {ROWS.map((row, r) => (
          <div key={r} className={cn('flex w-max items-center gap-10 pl-6 will-change-transform max-md:gap-7', `cw-${r}`)}>
            {row.map((c) => <span key={c.slug} className="inline-flex items-center gap-2.5 text-[20px] font-semibold tracking-[-0.02em] whitespace-nowrap"><CompanyTile c={c} size={36} wide />{c.name}</span>)}
          </div>
        ))}
      </div>
    </section>
  );
}
