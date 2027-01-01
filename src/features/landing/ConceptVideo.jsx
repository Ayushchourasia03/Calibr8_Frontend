import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Gauge, GitCommitHorizontal, Pause, Play, RotateCcw, Sigma, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LogoMark } from '@/components/layout/Logo';

/*
 * Sample concept video, drawn as motion graphics: "Thinking in halves", the idea behind
 * binary search. It teaches the thought (notice → question → insight → apply), not a problem.
 */

const SECRET = 73;
// lo/hi after each yes/no question, from a real halving run over 1..100
const HALVINGS = (() => {
  const out = [[1, 100]];
  let lo = 1;
  let hi = 100;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (SECRET > mid) lo = mid + 1;
    else hi = mid;
    out.push([lo, hi]);
  }
  return out;
})();
const QUESTIONS = HALVINGS.length - 1; // 7

const SCENES = [
  { id: 'intro', chapter: 'Intro', dur: 3400, say: 'Thinking in halves. The idea behind binary search.' },
  { id: 'notice', chapter: 'Notice', dur: 4200, say: 'I am thinking of a number between 1 and 100.' },
  { id: 'naive', chapter: 'Notice', dur: 5000, say: 'Guessing one by one could take up to 100 tries.' },
  { id: 'question', chapter: 'Question', dur: 5000, say: 'Ask a better question: is it bigger than 50? One answer rules out half.' },
  { id: 'halving', chapter: 'Insight', dur: 6600, say: 'Every answer throws away half of what is left.' },
  { id: 'insight', chapter: 'Insight', dur: 4400, say: 'Seven questions, not one hundred.' },
  { id: 'pattern', chapter: 'Apply', dur: 4800, say: 'When the possibilities are ordered, ask the question that cuts them in half.' },
  { id: 'apply', chapter: 'Apply', dur: 5600, say: 'The same thought solves very different problems.' },
  { id: 'outro', chapter: 'Apply', dur: 4000, say: 'Binary search is not a trick. It is a question you learn to ask.' },
];
const STARTS = SCENES.reduce((a, s, i) => [...a, i ? a[i - 1] + SCENES[i - 1].dur : 0], []);
const TOTAL = STARTS.at(-1) + SCENES.at(-1).dur;
const CHAPTERS = [...new Set(SCENES.map((s) => s.chapter))].map((c) => ({ name: c, at: STARTS[SCENES.findIndex((s) => s.chapter === c)] }));
const TICK = 50;

const mmss = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;

/** Words that rise in one after another. */
function Kinetic({ text, className, delay = 0, step = 0.07 }) {
  return (
    <span className={className}>
      {text.split(' ').map((w, i) => (
        <span key={i} className="cv-word" style={{ animationDelay: `${delay + i * step}s` }}>{w}&nbsp;</span>
      ))}
    </span>
  );
}

/** 100 slim ticks for the numbers 1..100. */
function NumberLine({ lit = 0, lo = 1, hi = 100, secret = false, dimLeft = 0 }) {
  return (
    <div className="w-[min(560px,62vw)] max-w-full">
      <div className="flex h-14 items-end gap-[2px]">
        {Array.from({ length: 100 }, (_, k) => {
          const n = k + 1;
          const out = n < lo || n > hi || n <= dimLeft;
          const on = n <= lit;
          return (
            <span
              key={n}
              className={cn(
                'flex-1 rounded-[2px] transition-all duration-500',
                out ? 'h-3 bg-white/10' : on ? 'h-12 bg-[#ff8fa3] shadow-[0_0_8px_#ff4d6d]' : 'h-8 bg-white/45',
                !out && lo === hi && n === lo && 'h-14 bg-emerald-300 shadow-[0_0_16px_#34d399]',
                secret && n === SECRET && 'cv-secret',
              )}
            />
          );
        })}
      </div>
      <div className="mt-2 flex justify-between font-mono text-[11px] text-white/50"><span>1</span><span>50</span><span>100</span></div>
    </div>
  );
}

function Scene({ s, local }) {
  switch (s.id) {
    case 'intro':
      return (
        <div className="text-center">
          <span className="cv-pop mb-4 inline-flex items-center gap-1.5 rounded-pill border border-white/15 bg-white/5 px-3 py-1 font-mono text-[11px] tracking-[0.14em] text-white/70">CONCEPT · BINARY SEARCH</span>
          <h3 className="m-0 text-[clamp(30px,5.4vw,60px)] leading-[1] font-light tracking-[-0.04em]">
            <Kinetic text="Thinking in" delay={0.2} />
            <br />
            <span className="cv-word bg-[linear-gradient(90deg,#7cc0ff,#a78bfa,#f0abfc)] bg-clip-text font-semibold text-transparent" style={{ animationDelay: '.55s' }}>halves.</span>
          </h3>
          <span className="cv-line mx-auto mt-5 block h-[2px] w-40 bg-grad" />
        </div>
      );
    case 'notice':
      return (
        <div className="flex w-full flex-col items-center gap-6">
          <p className="m-0 text-center text-[clamp(18px,2.6vw,30px)] leading-tight font-light"><Kinetic text="I'm thinking of a number" /><br /><Kinetic text="between 1 and 100." delay={0.4} className="font-semibold" /></p>
          <div className="cv-pop" style={{ animationDelay: '.9s' }}><NumberLine /></div>
        </div>
      );
    case 'naive': {
      const lit = Math.min(100, Math.floor(Math.max(0, local - 700) / 38));
      return (
        <div className="flex w-full flex-col items-center gap-5">
          <p className="m-0 text-center text-[clamp(18px,2.6vw,30px)] font-light"><Kinetic text="Guess one by one?" /></p>
          <NumberLine lit={lit} />
          <div className="flex items-center gap-3 font-mono text-[13px]">
            <span className="rounded-md border border-[#ff4d6d]/40 bg-[#ff4d6d]/10 px-2.5 py-1 text-[#ff8fa3]">tries: {String(lit).padStart(3, ' ')}</span>
            {lit >= 100 && <span className="cv-pop text-white/70">up to 100 tries. Too slow.</span>}
          </div>
        </div>
      );
    }
    case 'question':
      return (
        <div className="flex w-full flex-col items-center gap-4">
          <p className="m-0 text-[clamp(16px,2.2vw,24px)] font-light text-white/80"><Kinetic text="Ask a better question:" /></p>
          <div className="flex items-center gap-3">
            <span className="cv-pop rounded-2xl rounded-bl-sm bg-white px-4 py-2 text-[clamp(15px,2vw,22px)] font-semibold text-[#0a1530]" style={{ animationDelay: '.5s' }}>Is it bigger than 50?</span>
            <span className="cv-pop rounded-2xl rounded-br-sm bg-emerald-400 px-3 py-2 text-[clamp(15px,2vw,22px)] font-bold text-[#03140c]" style={{ animationDelay: '1.6s' }}>Yes.</span>
          </div>
          <NumberLine dimLeft={local > 2300 ? 50 : 0} />
          <span className={cn('font-mono text-[12.5px] text-white/70 transition-opacity duration-500', local > 2600 ? 'opacity-100' : 'opacity-0')}>one question → 50 numbers ruled out</span>
        </div>
      );
    case 'halving': {
      const step = Math.min(QUESTIONS, Math.floor(local / 760));
      const [lo, hi] = HALVINGS[step];
      return (
        <div className="flex w-full flex-col items-center gap-4">
          <p className="m-0 text-[clamp(16px,2.2vw,24px)] font-light"><Kinetic text="Every answer throws away half." /></p>
          <NumberLine lo={lo} hi={hi} />
          <div className="grid grid-cols-3 gap-2 font-mono text-[12px] sm:gap-4">
            <span className="rounded-md border border-white/12 bg-white/5 px-3 py-1.5">questions <b className="text-white">{step}</b></span>
            <span className="rounded-md border border-white/12 bg-white/5 px-3 py-1.5">range <b className="text-white">{lo}–{hi}</b></span>
            <span className="rounded-md border border-white/12 bg-white/5 px-3 py-1.5">left <b className={hi === lo ? 'text-emerald-300' : 'text-white'}>{hi - lo + 1}</b></span>
          </div>
        </div>
      );
    }
    case 'insight':
      return (
        <div className="text-center">
          <p className="m-0 text-[clamp(34px,6vw,72px)] leading-none font-semibold tracking-[-0.04em]"><Kinetic text={`${QUESTIONS} questions,`} /></p>
          <p className="m-0 mt-1 text-[clamp(22px,3.4vw,40px)] font-light text-white/60"><Kinetic text="not 100." delay={0.5} /></p>
          <div className="mt-6 flex justify-center gap-1.5">
            {Array.from({ length: QUESTIONS }, (_, k) => <span key={k} className="cv-pop size-3 rounded-full bg-grad shadow-[0_0_12px_var(--accent-2)]" style={{ animationDelay: `${0.9 + k * 0.1}s` }} />)}
          </div>
          <p className="cv-pop mt-5 mb-0 font-mono text-[12.5px] text-white/60" style={{ animationDelay: '1.8s' }}>each answer halves what is left → log₂(100) ≈ 7</p>
        </div>
      );
    case 'pattern':
      return (
        <div className="flex flex-col items-center gap-6 text-center">
          <span className="cv-pop inline-flex items-center gap-1.5 rounded-pill bg-[linear-gradient(90deg,#f59e0b,#f472b6)] px-3 py-1 font-mono text-[11px] font-bold tracking-[0.14em] text-[#1a0b12]"><Sparkles size={12} aria-hidden="true" />THE THOUGHT</span>
          <p className="m-0 max-w-[620px] text-[clamp(18px,2.8vw,32px)] leading-tight font-light">
            <Kinetic text="When the possibilities are ordered," delay={0.3} />
            <Kinetic text="ask the question that cuts them in half." delay={0.9} className="font-semibold" />
          </p>
          <div className="cv-split flex h-3 w-[min(70%,420px)] gap-1" aria-hidden="true">
            {[0, 1, 2, 3].map((k) => <span key={k} className="h-full rounded-pill bg-white/80" style={{ animationDelay: `${1.6 + k * 0.35}s` }} />)}
          </div>
        </div>
      );
    case 'apply':
      return (
        <div className="flex w-full flex-col items-center gap-4">
          <p className="m-0 text-[clamp(18px,2.6vw,30px)] font-light"><Kinetic text="Same thought, different problems." /></p>
          <div className="grid w-[min(92%,640px)] grid-cols-2 gap-2.5">
            {[[BookOpen, 'Finding a word in a dictionary'], [GitCommitHorizontal, 'The first bad commit (git bisect)'], [Gauge, 'The slowest speed that still finishes in time'], [Sigma, '√2 to six decimal places']].map(([I, t], k) => (
              <span key={t} className="cv-pop flex items-center gap-2.5 rounded-lg border border-white/12 bg-white/[.06] px-3 py-2.5 text-[clamp(11px,1.3vw,14px)]" style={{ animationDelay: `${0.5 + k * 0.45}s` }}>
                <span className="grid size-7 shrink-0 place-items-center rounded-md bg-grad text-on-accent"><I size={15} aria-hidden="true" /></span>{t}
              </span>
            ))}
          </div>
        </div>
      );
    default:
      return (
        <div className="text-center">
          <p className="m-0 text-[clamp(20px,3vw,34px)] font-light text-white/75"><Kinetic text="Binary search isn't a trick." /></p>
          <p className="m-0 mt-2 text-[clamp(22px,3.4vw,40px)] font-semibold tracking-[-0.02em]"><Kinetic text="It's a question you learn to ask." delay={0.7} /></p>
          <span className="cv-pop mt-6 inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-white/55" style={{ animationDelay: '1.8s' }}><LogoMark size={22} />CALIBR8 · CONCEPT VIDEOS</span>
        </div>
      );
  }
}

/** `paused` is the page's own pause switch: it stops the video and keeps it from starting by itself. */
export function ConceptVideo({ paused = false }) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => setT((x) => Math.min(TOTAL - 1, x + TICK)), TICK);
    return () => clearInterval(id);
  }, [playing]);
  useEffect(() => {
    if (t >= TOTAL - 1) setPlaying(false);
  }, [t]);

  const idx = useMemo(() => {
    let i = 0;
    while (i < SCENES.length - 1 && t >= STARTS[i + 1]) i++;
    return i;
  }, [t]);
  const s = SCENES[idx];
  const done = t >= TOTAL - 1;
  const play = () => {
    setStarted(true);
    if (done) setT(0);
    setPlaying(true);
  };
  const userPaused = useRef(false);
  const toggle = () => {
    userPaused.current = playing;
    if (playing) setPlaying(false); else play();
  };

  // Starts by itself when scrolled into view (unless the visitor prefers reduced motion or paused it),
  // and pauses when scrolled away.
  const frame = useRef(null);
  useEffect(() => { if (paused) setPlaying(false); }, [paused]);
  useEffect(() => {
    const el = frame.current;
    if (!el || paused || typeof IntersectionObserver === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!userPaused.current) {
          setStarted(true);
          setT((x) => (x >= TOTAL - 1 ? 0 : x));
          setPlaying(true);
        }
      } else setPlaying(false);
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [paused]);
  const seek = (ms) => {
    setStarted(true);
    setT(Math.max(0, Math.min(TOTAL - 1, ms)));
  };

  return (
    <figure ref={frame} className="m-0">
      <div className={cn('cv-stage group relative aspect-video overflow-hidden max-sm:aspect-[4/3.6] rounded-xl border border-line-strong bg-[#05080f] text-white shadow-glow', !playing && 'cv-paused')}>
        <div aria-hidden="true" className="cv-bg absolute inset-0" />
        <span className="absolute top-3 left-3 z-2 inline-flex items-center gap-1.5 rounded-pill bg-black/45 px-2.5 py-1 text-[11px] font-semibold tracking-wide backdrop-blur">
          <Sparkles size={12} aria-hidden="true" />AI-generated sample
        </span>
        <span className="absolute top-3 right-3 z-2 rounded-pill bg-black/45 px-2.5 py-1 font-mono text-[11px] text-white/70 backdrop-blur">{s.chapter}</span>

        <div key={started ? idx : 'poster'} className="absolute inset-0 flex items-center justify-center px-[6%] pt-10 pb-24">
          <Scene s={started ? s : SCENES[0]} local={t - STARTS[idx]} />
        </div>
        <p className="sr-only" aria-live="polite">{started ? s.say : ''}</p>

        {!started && (
          <button type="button" onClick={play} aria-label="Play the sample concept video: Thinking in halves" className="absolute inset-0 z-3 grid place-items-center bg-black/35 transition hover:bg-black/25">
            <span className="grid size-21 place-items-center rounded-full bg-white/95 text-[#0a1530] shadow-[0_20px_50px_-10px_rgba(0,0,0,.6)] transition group-hover:scale-105">
              <Play size={32} fill="currentColor" className="ml-1" aria-hidden="true" />
            </span>
          </button>
        )}

        {/* Controls */}
        <div className="absolute inset-x-0 bottom-0 z-2 bg-gradient-to-t from-black/80 to-transparent px-3 pt-8 pb-2.5">
          <div className="mb-2 flex gap-1">
            {CHAPTERS.map((c, k) => {
              const end = CHAPTERS[k + 1]?.at ?? TOTAL;
              const fill = Math.max(0, Math.min(1, (t - c.at) / (end - c.at)));
              return (
                <button key={c.name} type="button" onClick={() => seek(c.at)} aria-label={`Jump to ${c.name}`} className="group/ch relative h-6 flex-1 text-left" style={{ flexGrow: end - c.at }}>
                  <span className="absolute inset-x-0 top-0 h-1 overflow-hidden rounded-pill bg-white/20 transition-all group-hover/ch:h-1.5">
                    <span className="block h-full bg-grad" style={{ width: `${fill * 100}%` }} />
                  </span>
                  <span className={cn('absolute top-2 left-0 font-mono text-[10px] whitespace-nowrap transition-colors', s.chapter === c.name && started ? 'text-white' : 'text-white/60 max-sm:hidden', k === CHAPTERS.length - 1 && 'max-sm:right-0 max-sm:left-auto')}>{c.name}</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : done ? 'Replay' : 'Play'} className="grid size-7 place-items-center rounded-full text-white hover:bg-white/15">
              {playing ? <Pause size={15} fill="currentColor" /> : done ? <RotateCcw size={15} /> : <Play size={15} fill="currentColor" />}
            </button>
            <span className="font-mono text-[11px] text-white/70 tabular-nums">{mmss(t)} / {mmss(TOTAL)}</span>
            <span className="ml-auto text-[11px] text-white/50 max-sm:hidden">Thinking in halves · 1×</span>
          </div>
        </div>
      </div>
    </figure>
  );
}
