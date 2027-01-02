import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, Building2, CalendarCheck, Check, Flame, GraduationCap, List as ListIcon, MousePointer2, Send } from 'lucide-react';
import { RaceTrack } from '@/components/layout/scene/RaceCar';
import { ThemeScene } from '@/components/layout/scene/ThemeScene';
import { LogoMark, Wordmark } from '@/components/layout/Logo';
import { Coin } from '@/components/ui';
import { cn } from '@/lib/utils';
import { useTheme } from '@/theme/ThemeProvider';
import { loadThemeFonts } from '@/theme/skins';

const W = 960;
const H = 600;
const RAIL = [CalendarCheck, ListIcon, BookOpen, GraduationCap, Building2];

const K = ({ children }) => <span style={{ color: 'var(--sx-kw)' }}>{children}</span>;
const F = ({ children }) => <span style={{ color: 'var(--sx-fn)' }}>{children}</span>;
const N = ({ children }) => <span style={{ color: 'var(--sx-num)' }}>{children}</span>;
const CODE = [
  <><K>def</K> <F>two_sum</F>(nums, target):</>,
  <>{'    '}seen = {'{}'}</>,
  <>{'    '}<K>for</K> i, x <K>in</K> <F>enumerate</F>(nums):</>,
  <>{'        '}<K>if</K> target - x <K>in</K> seen:</>,
  <>{'            '}<K>return</K> seen[target - x], i</>,
  <>{'        '}seen[x] = i</>,
  <>{'    '}<K>return</K> <N>-1</N>, <N>-1</N></>,
];

/**
 * A small working copy of Calibr8 in a store theme, drawn live with the theme's own colours, fonts, shapes
 * and background: code is written, submitted and accepted, on a loop (styles/demo.css). No image or video.
 * `mode` is light or dark, apart from the page around it.
 */
export function ThemeDemo({ id, name, mode, className }) {
  const { motion } = useTheme();
  const box = useRef(null);
  const [scale, setScale] = useState(0);
  useEffect(() => loadThemeFonts(id), [id]);
  useLayoutEffect(() => {
    const fit = () => setScale(box.current.clientWidth / W);
    fit();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(fit);
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  const chip = 'inline-flex h-9 items-center gap-2 rounded-pill border border-line bg-card-2 px-3.5 text-[14px] font-bold';
  return (
    <div ref={box} role="img" aria-label={`Calibr8 in the ${name} theme, ${mode} version`} className={cn('relative aspect-[8/5] w-full overflow-hidden rounded-md border border-line-strong', className)}>
      <div key={id} className="skin-box absolute top-0 left-0 flex origin-top-left flex-col p-3.5" data-skin={id} data-theme={mode} aria-hidden="true" style={{ width: W, height: H, transform: `scale(${scale})`, '--stage-w': `${W}px` }}>
        <ThemeScene skin={id} still={!motion} />
        <div className="flex h-14 shrink-0 items-center gap-3 rounded-pill border border-line bg-topbar px-4 shadow-glow">
          <LogoMark size={30} /><Wordmark />
          <span className="grow" />
          <span className={chip}><span className="relative"><Coin />
            <b className="demo-coin absolute -top-1 left-0 text-[15px] whitespace-nowrap text-success">+2</b></span>342</span>
          <span className={chip}><Flame size={16} className="text-streak" /><span className="demo-streak">13 days</span></span>
        </div>
        <div className="mt-3.5 flex min-h-0 flex-1 gap-3.5">
          <div className="flex w-[52px] shrink-0 flex-col items-center gap-3 pt-2">
            {RAIL.map((I, k) => <span key={k} className={cn('grid h-10 w-12 place-items-center rounded-md', k === 1 ? 'bg-grad text-on-accent shadow-btn' : 'text-muted')}><I size={20} /></span>)}
          </div>
          {/* room is left below and beside the cards, so the theme's own scenery shows */}
          <div className="grid min-w-0 flex-1 grid-cols-[0.8fr_1fr] gap-3.5 pr-[84px] pb-[158px]">
            <div className="flex min-h-0 flex-col rounded-lg border border-line bg-card-solid p-5 shadow-card">
              <div className="demo-title text-[31px] leading-tight text-title">Two Sum</div>
              <div className="mt-2.5 flex gap-2 text-[13px] font-semibold"><span className="rounded-pill bg-success-bg px-3 py-1 text-success">Easy</span><span className="rounded-pill bg-fill-2 px-3 py-1">Arrays</span></div>
              <p className="mt-4 mb-0 text-[16px] leading-relaxed">You are given an array of numbers and a target. Return the two positions that add up to it.</p>
              <div className="mt-4 rounded-md border border-line bg-fill px-3.5 py-2.5 font-mono text-[14px] text-muted">[2, 7, 11, 15], 9 → 0, 1</div>
              <div className="mt-auto flex items-baseline justify-between text-[14px] text-muted"><span>Arrays progress</span><b className="text-[17px] text-fg">72%</b></div>
              <div className="mt-2 h-2.5 shrink-0 overflow-hidden rounded-pill bg-fill-2"><div className="demo-bar h-full w-[72%] rounded-pill bg-grad" /></div>
            </div>
            <div className="relative flex min-h-0 flex-col overflow-hidden rounded-lg border border-line-strong bg-code shadow-card">
              <div className="flex items-center border-b border-line bg-fill px-4 py-2.5 text-[14px] font-semibold text-muted">Python3</div>
              <div className="demo-code flex-1 px-4 py-4 font-mono text-[15px] leading-[1.95] whitespace-pre text-code-fg">
                {CODE.map((line, k) => <div key={k} className="flex"><span className="w-7 shrink-0 text-code-gutter">{k + 1}</span><span className="demo-line" style={{ '--k': k }}>{line}</span></div>)}
              </div>
              <div className="relative flex h-16 items-center justify-between border-t border-line bg-card-solid px-4">
                <span className="demo-result inline-flex items-center gap-2 text-[18px] font-bold text-success"><span className="grid size-7 place-items-center rounded-full bg-success text-on-success"><Check size={17} strokeWidth={3} /></span>Accepted</span>
                <span className="demo-submit inline-flex h-10 items-center gap-2 rounded-pill bg-grad px-5 text-[15px] font-semibold text-on-accent shadow-btn"><Send size={15} />Submit</span>
                <MousePointer2 size={26} className="demo-cursor absolute right-10 bottom-0 fill-white text-black" />
              </div>
            </div>
          </div>
        </div>
        {id === 'racer' && <RaceTrack />}
      </div>
    </div>
  );
}
